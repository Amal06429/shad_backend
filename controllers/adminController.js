const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = new PrismaClient();

// Admin login
const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Email and password are required'
      });
    }

    // Find admin by email
    const admin = await prisma.admin.findUnique({
      where: { email }
    });

    if (!admin) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, admin.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      { 
        id: admin.id, 
        email: admin.email, 
        role: 'admin' 
      },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      data: {
        admin: {
          id: admin.id,
          name: admin.name,
          email: admin.email
        },
        token
      },
      message: 'Login successful'
    });
  } catch (error) {
    console.error('Error in admin login:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to login'
    });
  }
};

// Create admin account
const createAdmin = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Name, email and password are required'
      });
    }

    // Check if admin already exists
    const existingAdmin = await prisma.admin.findUnique({
      where: { email }
    });

    if (existingAdmin) {
      return res.status(400).json({
        success: false,
        error: 'Admin with this email already exists'
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create admin
    const admin = await prisma.admin.create({
      data: {
        name,
        email,
        password: hashedPassword
      },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true
      }
    });

    res.status(201).json({
      success: true,
      data: admin,
      message: 'Admin account created successfully'
    });
  } catch (error) {
    console.error('Error creating admin:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create admin account'
    });
  }
};

// Create doctor user account
const createDoctorUser = async (req, res) => {
  try {
    const { doctorCode, email, password } = req.body;
    
    if (!doctorCode || !email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Doctor code, email and password are required'
      });
    }

    // Check if doctor exists in the doctors table
    const doctor = await prisma.doctor.findUnique({
      where: { code: doctorCode }
    });

    if (!doctor) {
      return res.status(404).json({
        success: false,
        error: 'Doctor not found with this code'
      });
    }

    // Check if doctor user already exists
    const existingDoctorUser = await prisma.doctorUser.findFirst({
      where: {
        OR: [
          { doctorCode },
          { email }
        ]
      }
    });

    if (existingDoctorUser) {
      return res.status(400).json({
        success: false,
        error: 'Doctor user account already exists for this doctor or email'
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create doctor user
    const doctorUser = await prisma.doctorUser.create({
      data: {
        doctorCode,
        email,
        password: hashedPassword,
        isVerified: true // Admin is creating it, so mark as verified
      },
      select: {
        id: true,
        doctorCode: true,
        email: true,
        isVerified: true,
        createdAt: true
      }
    });

    res.status(201).json({
      success: true,
      data: {
        ...doctorUser,
        doctor: {
          code: doctor.code,
          name: doctor.name,
          qualification: doctor.qualification
        }
      },
      message: 'Doctor user account created successfully'
    });
  } catch (error) {
    console.error('Error creating doctor user:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create doctor user account'
    });
  }
};

// Get dashboard statistics
const getDashboardStats = async (req, res) => {
  try {
    const [
      totalDoctors,
      totalUsers,
      totalBookings,
      pendingBookings,
      approvedBookings,
      rejectedBookings,
      todayBookings,
      doctorUsers
    ] = await Promise.all([
      prisma.doctor.count(),
      prisma.user.count(),
      prisma.booking.count(),
      prisma.booking.count({ where: { status: 'pending' } }),
      prisma.booking.count({ where: { status: 'approved' } }),
      prisma.booking.count({ where: { status: 'rejected' } }),
      prisma.booking.count({
        where: {
          createdAt: {
            gte: new Date(new Date().setHours(0, 0, 0, 0))
          }
        }
      }),
      prisma.doctorUser.count()
    ]);

    // Get recent bookings
    const recentBookings = await prisma.booking.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: { name: true, email: true }
        },
        doctor: {
          select: { name: true, code: true }
        }
      }
    });

    res.json({
      success: true,
      data: {
        stats: {
          doctors: totalDoctors,
          users: totalUsers,
          doctorUsers: doctorUsers,
          bookings: {
            total: totalBookings,
            pending: pendingBookings,
            approved: approvedBookings,
            rejected: rejectedBookings,
            today: todayBookings
          }
        },
        recentBookings
      }
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch dashboard statistics'
    });
  }
};

// Get all doctor users
const getDoctorUsers = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;

    const [doctorUsers, total] = await Promise.all([
      prisma.doctorUser.findMany({
        include: {
          // We don't have a direct relation, so we'll need to manually join
        },
        orderBy: { createdAt: 'desc' },
        skip: (parseInt(page) - 1) * parseInt(limit),
        take: parseInt(limit),
        select: {
          id: true,
          doctorCode: true,
          email: true,
          isVerified: true,
          createdAt: true
        }
      }),
      prisma.doctorUser.count()
    ]);

    // Manually get doctor information for each doctor user
    const doctorUsersWithInfo = await Promise.all(
      doctorUsers.map(async (doctorUser) => {
        const doctor = await prisma.doctor.findUnique({
          where: { code: doctorUser.doctorCode },
          select: {
            name: true,
            qualification: true,
            department: true
          }
        });
        return {
          ...doctorUser,
          doctor
        };
      })
    );

    res.json({
      success: true,
      data: {
        doctorUsers: doctorUsersWithInfo,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });
  } catch (error) {
    console.error('Error fetching doctor users:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch doctor users'
    });
  }
};

module.exports = {
  adminLogin,
  createAdmin,
  createDoctorUser,
  getDashboardStats,
  getDoctorUsers
};