// Simple in-memory version for demo without Prisma dependency issues
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 5000;

// In-memory storage for demo
const storage = {
  admins: [],
  doctors: [
    { code: 'D001', name: 'Dr. John Smith', qualification: 'MBBS, MD', department: 'CARDIO', rate: 150 },
    { code: 'D002', name: 'Dr. Sarah Johnson', qualification: 'MBBS, MS', department: 'NEURO', rate: 200 },
    { code: 'D003', name: 'Dr. Mike Wilson', qualification: 'MBBS, DM', department: 'ORTHO', rate: 175 }
  ],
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

// === HEALTH CHECK ===
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: 'SHADE Backend API is running',
    timestamp: new Date().toISOString()
  });
});

// === ADMIN ROUTES ===
app.post('/api/admin/auth/create', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    
    if (storage.admins.find(a => a.email === email)) {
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
    
    storage.admins.push(admin);
    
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
    
    const admin = storage.admins.find(a => a.email === email);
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

app.get('/api/admin/dashboard', authMiddleware, (req, res) => {
  const stats = {
    doctors: storage.doctors.length,
    users: storage.users.length,
    doctorUsers: storage.doctorUsers.length,
    bookings: {
      total: storage.bookings.length,
      pending: storage.bookings.filter(b => b.status === 'pending').length,
      approved: storage.bookings.filter(b => b.status === 'approved').length,
      rejected: storage.bookings.filter(b => b.status === 'rejected').length,
      today: storage.bookings.filter(b => 
        new Date(b.createdAt).toDateString() === new Date().toDateString()
      ).length
    }
  };
  
  const recentBookings = storage.bookings
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5);
  
  res.json({
    success: true,
    data: { stats, recentBookings }
  });
});

app.post('/api/admin/doctors/create-user', authMiddleware, async (req, res) => {
  try {
    const { doctorCode, email, password } = req.body;
    
    const doctor = storage.doctors.find(d => d.code === doctorCode);
    if (!doctor) {
      return res.status(404).json({ success: false, error: 'Doctor not found' });
    }
    
    if (storage.doctorUsers.find(du => du.doctorCode === doctorCode || du.email === email)) {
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
    
    storage.doctorUsers.push(doctorUser);
    
    res.status(201).json({
      success: true,
      data: { ...doctorUser, doctor, password: undefined }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// === DOCTOR ROUTES ===
app.get('/api/doctors', (req, res) => {
  const doctors = storage.doctors.map(doctor => ({
    ...doctor,
    pendingBookings: storage.bookings.filter(b => 
      b.doctorCode === doctor.code && b.status === 'pending'
    ).length
  }));
  
  res.json({ success: true, data: doctors });
});

app.post('/api/doctors/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    const doctorUser = storage.doctorUsers.find(du => du.email === email);
    if (!doctorUser) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }
    
    const isValid = await bcrypt.compare(password, doctorUser.password);
    if (!isValid) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }
    
    const doctor = storage.doctors.find(d => d.code === doctorUser.doctorCode);
    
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

app.get('/api/doctors/auth/dashboard', authMiddleware, (req, res) => {
  const { doctorCode } = req.user;
  const doctor = storage.doctors.find(d => d.code === doctorCode);
  const bookings = storage.bookings.filter(b => b.doctorCode === doctorCode);
  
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
    data: { doctor, stats, recentBookings }
  });
});

// === USER ROUTES ===
app.post('/api/users/auth/register', async (req, res) => {
  try {
    const { name, email, phone } = req.body;
    
    if (storage.users.find(u => u.email === email)) {
      return res.status(400).json({ success: false, error: 'User already exists' });
    }
    
    const user = {
      id: Date.now(),
      name,
      email,
      phone,
      createdAt: new Date()
    };
    
    storage.users.push(user);
    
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
    
    let user = storage.users.find(u => u.email === email);
    if (!user) {
      // Auto-register for demo
      user = {
        id: Date.now(),
        name: email.split('@')[0],
        email,
        createdAt: new Date()
      };
      storage.users.push(user);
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
app.post('/api/bookings', (req, res) => {
  try {
    const { userId, doctorCode, bookingDate, notes } = req.body;
    
    const user = storage.users.find(u => u.id == userId);
    const doctor = storage.doctors.find(d => d.code === doctorCode);
    
    if (!user || !doctor) {
      return res.status(404).json({ success: false, error: 'User or doctor not found' });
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
    
    storage.bookings.push(booking);
    
    res.status(201).json({
      success: true,
      data: booking,
      message: 'Booking created successfully'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/bookings/admin/all', authMiddleware, (req, res) => {
  const { status = 'all' } = req.query;
  
  let bookings = storage.bookings;
  if (status !== 'all') {
    bookings = bookings.filter(b => b.status === status);
  }
  
  res.json({
    success: true,
    data: {
      bookings: bookings.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
      pagination: { page: 1, limit: 20, total: bookings.length, pages: 1 }
    }
  });
});

app.patch('/api/bookings/admin/:id/status', authMiddleware, (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;
    
    const booking = storage.bookings.find(b => b.id == id);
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

app.get('/api/bookings/user/:userId', authMiddleware, (req, res) => {
  const { userId } = req.params;
  const bookings = storage.bookings.filter(b => b.userId == userId);
  
  res.json({
    success: true,
    data: {
      bookings: bookings.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
      pagination: { page: 1, limit: 10, total: bookings.length, pages: 1 }
    }
  });
});

// === INFO ROUTES ===
app.get('/api/login-info', (req, res) => {
  res.json({
    success: true,
    message: 'SHADE Hospital System Login Information',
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
        note: 'Created by admin via dashboard',
        example: { email: 'doctor@hospital.com', password: 'doctor123' }
      },
      user: {
        note: 'Any email works for demo',
        example: { email: 'patient@email.com' }
      }
    },
    sample_doctors: storage.doctors,
    current_data: {
      admins: storage.admins.length,
      doctor_users: storage.doctorUsers.length,
      users: storage.users.length,
      bookings: storage.bookings.length
    }
  });
});

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, error: 'Something went wrong!' });
});

app.listen(PORT, () => {
  console.log('🚀 SHADE Hospital System Started');
  console.log('================================');
  console.log(`🌐 Server: http://localhost:${PORT}`);
  console.log(`💚 Health: http://localhost:${PORT}/api/health`);
  console.log(`🔑 Login Info: http://localhost:${PORT}/api/login-info`);
  console.log('');
  console.log('📋 Quick Start:');
  console.log('1. Create admin: POST /api/admin/auth/create');
  console.log('   { "name": "Admin", "email": "admin@hospital.com", "password": "admin123" }');
  console.log('');
  console.log('2. Login via frontend:');
  console.log('   Admin: admin@hospital.com / admin123');
  console.log('   User: any-email@example.com (auto-creates)');
  console.log('================================');
});