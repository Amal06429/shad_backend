// Server with Zinc tool integration - reads real hospital/doctor data from database
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const zinc = require('./db-zinc');
const axios = require('axios');

// Django API endpoints
const DJANGO_API_BASE = 'https://drsunited.imcbs.com/api';

// Remote data fetching functions
const fetchRemoteData = async (endpoint) => {
  try {
    const response = await axios.get(`${DJANGO_API_BASE}${endpoint}`);
    return response.data;
  } catch (error) {
    console.error(`Error fetching from ${endpoint}:`, error.message);
    return null;
  }
};

const getRemoteDoctors = async (filters = {}) => {
  const doctors = await fetchRemoteData('/doctors/');
  if (!doctors || !Array.isArray(doctors)) return [];
  
  let filteredDoctors = doctors;
  
  // Apply filters
  if (filters.department) {
    filteredDoctors = filteredDoctors.filter(d => d.department === filters.department);
  }
  
  if (filters.search) {
    const searchLower = filters.search.toLowerCase();
    filteredDoctors = filteredDoctors.filter(d => 
      (d.name && d.name.toLowerCase().includes(searchLower)) ||
      (d.qualification && d.qualification.toLowerCase().includes(searchLower))
    );
  }
  
  return filteredDoctors.map(doctor => ({
    code: doctor.code,
    name: doctor.name,
    rate: doctor.rate,
    department: doctor.department,
    avg_con_time: doctor.avgcontime,
    qualification: doctor.qualification,
    synced_at: doctor.synced_at,
    timings: doctor.timings || []
  }));
};

const getRemoteDepartments = async () => {
  const departments = await fetchRemoteData('/departments/');
  return Array.isArray(departments) ? departments : [];
};

const getRemoteHospitalInfo = async () => {
  const hospital = await fetchRemoteData('/hospital/');
  return hospital ? [hospital] : [];
};

const getRemoteDoctorByCode = async (code) => {
  const doctors = await getRemoteDoctors();
  return doctors.find(d => d.code === code) || null;
};

const app = express();
const PORT = process.env.PORT || 5000;

// In-memory storage for application data (not affected by Zinc)
const appStorage = {
  admins: [],
  doctorUsers: [],
  users: [],
  bookings: []
};

// Middleware
app.use(cors());
app.use(express.json());

// Auth middleware
const authMiddleware = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ success: false, error: 'No token provided' });
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, error: 'Invalid token' });
  }
};

// Initialize database connection
const initializeDatabase = async () => {
  console.log('🔗 Testing database connection...');
  const connected = await zinc.testConnection();
  
  if (connected) {
    console.log('📋 Checking Zinc tables...');
    const tables = await zinc.checkZincTables();
    
    console.log('📊 Zinc Table Status:');
    Object.entries(tables).forEach(([table, info]) => {
      if (info.exists) {
        console.log(`   ✅ ${table}: ${info.count} records`);
      } else {
        console.log(`   ❌ ${table}: Missing (${info.error})`);
      }
    });
    
    const syncStatus = await zinc.getZincSyncStatus();
    console.log('🔄 Last Sync Status:', syncStatus);
  }
  
  return connected;
};

// === HEALTH & INFO ROUTES ===
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: 'SHADE Backend API with Zinc Integration',
    timestamp: new Date().toISOString()
  });
});

app.get('/api/zinc/status', async (req, res) => {
  try {
    const tables = await zinc.checkZincTables();
    const syncStatus = await zinc.getZincSyncStatus();
    
    res.json({
      success: true,
      data: {
        tables,
        syncStatus,
        connection: 'active'
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to get Zinc status',
      details: error.message
    });
  }
});

// === ADMIN ROUTES ===
app.post('/api/admin/auth/create', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    
    if (appStorage.admins.find(a => a.email === email)) {
      return res.status(400).json({ success: false, error: 'Admin already exists' });
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);
    const admin = {
      id: Date.now(),
      name,
      email,
      password: hashedPassword,
      createdAt: new Date()
    };
    
    appStorage.admins.push(admin);
    
    res.status(201).json({
      success: true,
      data: { id: admin.id, name, email },
      message: 'Admin created successfully'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/admin/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    const admin = appStorage.admins.find(a => a.email === email);
    if (!admin) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }
    
    const isValid = await bcrypt.compare(password, admin.password);
    if (!isValid) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }
    
    const token = jwt.sign(
      { id: admin.id, email, role: 'admin' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );
    
    res.json({
      success: true,
      data: {
        admin: { id: admin.id, name: admin.name, email },
        token
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/admin/dashboard', authMiddleware, async (req, res) => {
  try {
    // Get data from local database first, fallback to Django API
    let doctors = await zinc.getDoctors();
    let departments = await zinc.getDepartments();
    
    // Fallback to Django API if local data is empty
    if (!doctors || doctors.length === 0) {
      console.log('📡 Fetching doctors for dashboard from Django API...');
      doctors = await getRemoteDoctors();
    }
    if (!departments || departments.length === 0) {
      console.log('📡 Fetching departments for dashboard from Django API...');
      departments = await getRemoteDepartments();
    }
    
    const stats = {
      doctors: doctors.length,
      departments: departments.length,
      users: appStorage.users.length,
      doctorUsers: appStorage.doctorUsers.length,
      bookings: {
        total: appStorage.bookings.length,
        pending: appStorage.bookings.filter(b => b.status === 'pending').length,
        approved: appStorage.bookings.filter(b => b.status === 'approved').length,
        rejected: appStorage.bookings.filter(b => b.status === 'rejected').length,
        today: appStorage.bookings.filter(b => 
          new Date(b.createdAt).toDateString() === new Date().toDateString()
        ).length
      }
    };
    
    // Get recent bookings with real doctor information
    const recentBookings = appStorage.bookings
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 5);
    
    // Enrich bookings with doctor data (try local first, then remote)
    for (let booking of recentBookings) {
      let doctorData = await zinc.getDoctorByCode(booking.doctorCode);
      if (!doctorData) {
        doctorData = await getRemoteDoctorByCode(booking.doctorCode);
      }
      if (doctorData) {
        booking.doctor = doctorData;
      }
    }
    
    res.json({
      success: true,
      data: { 
        stats, 
        recentBookings,
        zincDataCount: {
          doctors: doctors.length,
          departments: departments.length
        },
        dataSource: doctors.length > 0 ? 'live_django_api' : 'local_empty'
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/admin/doctors/create-user', authMiddleware, async (req, res) => {
  try {
    const { doctorCode, email, password } = req.body;
    
    // Check if doctor exists in Zinc data
    const doctor = await zinc.getDoctorByCode(doctorCode);
    if (!doctor) {
      return res.status(404).json({ success: false, error: 'Doctor not found in Zinc data' });
    }
    
    if (appStorage.doctorUsers.find(du => du.doctorCode === doctorCode || du.email === email)) {
      return res.status(400).json({ success: false, error: 'Doctor user already exists' });
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);
    const doctorUser = {
      id: Date.now(),
      doctorCode,
      email,
      password: hashedPassword,
      isVerified: true,
      createdAt: new Date()
    };
    
    appStorage.doctorUsers.push(doctorUser);
    
    res.status(201).json({
      success: true,
      data: { ...doctorUser, doctor, password: undefined },
      message: 'Doctor user account created successfully'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/admin/doctors/users', authMiddleware, async (req, res) => {
  try {
    const doctorUsersWithInfo = [];
    
    for (const doctorUser of appStorage.doctorUsers) {
      const doctor = await zinc.getDoctorByCode(doctorUser.doctorCode);
      doctorUsersWithInfo.push({
        ...doctorUser,
        doctor
      });
    }
    
    res.json({
      success: true,
      data: {
        doctorUsers: doctorUsersWithInfo,
        pagination: { page: 1, limit: 20, total: doctorUsersWithInfo.length, pages: 1 }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// === DOCTOR ROUTES (Reading from Zinc data) ===
app.get('/api/doctors', async (req, res) => {
  try {
    const { department, search } = req.query;
    
    // Try local database first
    let doctors = await zinc.getDoctors({ department, search });
    let source = 'zinc_database';
    
    // If no local data, fetch from Django API
    if (!doctors || doctors.length === 0) {
      console.log('📡 Fetching doctors from Django API...');
      doctors = await getRemoteDoctors({ department, search });
      source = 'django_api';
    }
    
    // Add booking counts for each doctor
    const doctorsWithBookings = doctors.map(doctor => ({
      ...doctor,
      pendingBookings: appStorage.bookings.filter(b => 
        b.doctorCode === doctor.code && b.status === 'pending'
      ).length
    }));
    
    res.json({ 
      success: true, 
      data: doctorsWithBookings,
      source,
      count: doctorsWithBookings.length
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/doctors/departments', async (req, res) => {
  try {
    // Try local database first
    let departments = await zinc.getDepartments();
    let source = 'zinc_database';
    
    // If no local data, fetch from Django API
    if (!departments || departments.length === 0) {
      console.log('📡 Fetching departments from Django API...');
      departments = await getRemoteDepartments();
      source = 'django_api';
    }
    
    res.json({ 
      success: true, 
      data: departments, 
      source,
      count: departments.length
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/doctors/:code', async (req, res) => {
  try {
    const { code } = req.params;
    
    // Try local database first
    let doctor = await zinc.getDoctorByCode(code);
    let source = 'zinc_database';
    
    // If no local data, fetch from Django API
    if (!doctor) {
      console.log(`📡 Fetching doctor ${code} from Django API...`);
      doctor = await getRemoteDoctorByCode(code);
      source = 'django_api';
    }
    
    if (!doctor) {
      return res.status(404).json({ success: false, error: 'Doctor not found' });
    }
    
    // Add booking information
    const bookings = appStorage.bookings.filter(b => b.doctorCode === code);
    doctor.bookingStats = {
      total: bookings.length,
      pending: bookings.filter(b => b.status === 'pending').length,
      approved: bookings.filter(b => b.status === 'approved').length,
      rejected: bookings.filter(b => b.status === 'rejected').length
    };
    
    res.json({ success: true, data: doctor, source });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/doctors/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    const doctorUser = appStorage.doctorUsers.find(du => du.email === email);
    if (!doctorUser) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }
    
    const isValid = await bcrypt.compare(password, doctorUser.password);
    if (!isValid) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }
    
    const doctor = await zinc.getDoctorByCode(doctorUser.doctorCode);
    
    const token = jwt.sign(
      { id: doctorUser.id, email, doctorCode: doctorUser.doctorCode, role: 'doctor' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );
    
    res.json({
      success: true,
      data: {
        doctorUser: { id: doctorUser.id, email: doctorUser.email, doctorCode: doctorUser.doctorCode },
        doctor,
        token
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/doctors/auth/dashboard', authMiddleware, async (req, res) => {
  try {
    const { doctorCode } = req.user;
    const doctor = await zinc.getDoctorByCode(doctorCode);
    
    if (!doctor) {
      return res.status(404).json({ success: false, error: 'Doctor not found' });
    }
    
    const bookings = appStorage.bookings.filter(b => b.doctorCode === doctorCode);
    
    const stats = {
      total: bookings.length,
      pending: bookings.filter(b => b.status === 'pending').length,
      approved: bookings.filter(b => b.status === 'approved').length,
      rejected: bookings.filter(b => b.status === 'rejected').length,
      today: bookings.filter(b => 
        new Date(b.createdAt).toDateString() === new Date().toDateString()
      ).length
    };
    
    const recentBookings = bookings
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 5);
    
    res.json({
      success: true,
      data: { doctor, stats, recentBookings, source: 'zinc_database' }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// === HOSPITAL ROUTES (Reading from Zinc data) ===
app.get('/api/hospitals', async (req, res) => {
  try {
    // Try local database first
    let hospitals = await zinc.getHospitalInfo();
    let source = 'zinc_database';
    
    // If no local data, fetch from Django API
    if (!hospitals || hospitals.length === 0) {
      console.log('📡 Fetching hospitals from Django API...');
      hospitals = await getRemoteHospitalInfo();
      source = 'django_api';
    }
    
    res.json({ 
      success: true, 
      data: hospitals, 
      source,
      count: hospitals.length
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// === USER ROUTES ===
app.post('/api/users/auth/register', async (req, res) => {
  try {
    const { name, email, phone } = req.body;
    
    if (appStorage.users.find(u => u.email === email)) {
      return res.status(400).json({ success: false, error: 'User already exists' });
    }
    
    const user = {
      id: Date.now(),
      name,
      email,
      phone,
      createdAt: new Date()
    };
    
    appStorage.users.push(user);
    
    res.status(201).json({
      success: true,
      data: user
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/users/auth/login', (req, res) => {
  try {
    const { email } = req.body;
    
    let user = appStorage.users.find(u => u.email === email);
    if (!user) {
      // Auto-register for demo
      user = {
        id: Date.now(),
        name: email.split('@')[0],
        email,
        createdAt: new Date()
      };
      appStorage.users.push(user);
    }
    
    const token = jwt.sign(
      { id: user.id, email, role: 'user' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );
    
    res.json({
      success: true,
      data: { user, token }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// === BOOKING ROUTES ===
app.post('/api/bookings', async (req, res) => {
  try {
    const { userId, doctorCode, bookingDate, notes } = req.body;
    
    const user = appStorage.users.find(u => u.id == userId);
    const doctor = await zinc.getDoctorByCode(doctorCode);
    
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    
    if (!doctor) {
      return res.status(404).json({ success: false, error: 'Doctor not found in Zinc data' });
    }
    
    const booking = {
      id: Date.now(),
      userId: parseInt(userId),
      doctorCode,
      bookingDate: new Date(bookingDate),
      notes,
      status: 'pending',
      createdAt: new Date(),
      user,
      doctor
    };
    
    appStorage.bookings.push(booking);
    
    res.status(201).json({
      success: true,
      data: booking,
      message: 'Booking created successfully with Zinc doctor data'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/bookings/admin/all', authMiddleware, async (req, res) => {
  try {
    const { status = 'all' } = req.query;
    
    let bookings = [...appStorage.bookings];
    if (status !== 'all') {
      bookings = bookings.filter(b => b.status === status);
    }
    
    // Enrich with latest doctor data from Zinc
    for (let booking of bookings) {
      const doctorData = await zinc.getDoctorByCode(booking.doctorCode);
      if (doctorData) {
        booking.doctor = doctorData;
      }
    }
    
    res.json({
      success: true,
      data: {
        bookings: bookings.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
        pagination: { page: 1, limit: 20, total: bookings.length, pages: 1 }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.patch('/api/bookings/admin/:id/status', authMiddleware, (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;
    
    const booking = appStorage.bookings.find(b => b.id == id);
    if (!booking) {
      return res.status(404).json({ success: false, error: 'Booking not found' });
    }
    
    booking.status = status;
    if (notes) booking.notes = notes;
    booking.updatedAt = new Date();
    
    res.json({
      success: true,
      data: booking,
      message: `Booking ${status} successfully`
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/bookings/user/:userId', authMiddleware, async (req, res) => {
  try {
    const { userId } = req.params;
    const bookings = appStorage.bookings.filter(b => b.userId == userId);
    
    // Enrich with latest doctor data from Zinc
    for (let booking of bookings) {
      const doctorData = await zinc.getDoctorByCode(booking.doctorCode);
      if (doctorData) {
        booking.doctor = doctorData;
      }
    }
    
    res.json({
      success: true,
      data: {
        bookings: bookings.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
        pagination: { page: 1, limit: 10, total: bookings.length, pages: 1 }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// === INFO ROUTES ===
app.get('/api/login-info', async (req, res) => {
  try {
    const doctors = await zinc.getDoctors();
    const departments = await zinc.getDepartments();
    const hospitals = await zinc.getHospitalInfo();
    
    res.json({
      success: true,
      message: 'SHADE Hospital System with Zinc Integration',
      credentials: {
        admin: {
          email: 'admin@hospital.com',
          password: 'admin123',
          steps: [
            '1. Create admin via POST /api/admin/auth/create',
            '2. Login via frontend with above credentials'
          ]
        },
        doctor: {
          note: 'Created by admin via dashboard using real Zinc doctor codes',
          available_codes: doctors.slice(0, 5).map(d => d.code)
        },
        user: {
          note: 'Any email works for demo',
          example: { email: 'patient@email.com' }
        }
      },
      zinc_data: {
        doctors: doctors.length,
        departments: departments.length,
        hospitals: hospitals.length,
        sample_doctors: doctors.slice(0, 3).map(d => ({
          code: d.code,
          name: d.name,
          department: d.department,
          qualification: d.qualification
        }))
      },
      current_app_data: {
        admins: appStorage.admins.length,
        doctor_users: appStorage.doctorUsers.length,
        users: appStorage.users.length,
        bookings: appStorage.bookings.length
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, error: 'Something went wrong!' });
});

// Start server
const startServer = async () => {
  const dbConnected = await initializeDatabase();
  
  app.listen(PORT, () => {
    console.log('🏥 SHADE Hospital System with Zinc Integration');
    console.log('=============================================');
    console.log(`🌐 Server: http://localhost:${PORT}`);
    console.log(`💚 Health: http://localhost:${PORT}/api/health`);
    console.log(`🔧 Zinc Status: http://localhost:${PORT}/api/zinc/status`);
    console.log(`🔑 Login Info: http://localhost:${PORT}/api/login-info`);
    console.log('');
    console.log(`📊 Database: ${dbConnected ? '✅ Connected to Zinc data' : '❌ Using fallback mode'}`);
    console.log('');
    console.log('📋 Quick Start:');
    console.log('1. Create admin: POST /api/admin/auth/create');
    console.log('2. Login: admin@hospital.com / admin123');
    console.log('3. System now uses REAL Zinc doctor/hospital data!');
    console.log('=============================================');
  });
};

startServer();