const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = new PrismaClient();

// Doctor login
const doctorLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Email and password are required'
      });
    }

    // Find doctor user by email
    const doctorUser = await prisma.doctorUser.findUnique({
      where: { email }
    });

    if (!doctorUser) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }

    if (!doctorUser.isVerified) {
      return res.status(401).json({
        success: false,
        error: 'Account not verified. Please contact admin.'
      });
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, doctorUser.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }

    // Get doctor information
    const doctor = await prisma.doctor.findUnique({
      where: { code: doctorUser.doctorCode },
      select: {
        code: true,
        name: true,
        qualification: true,
        department: true,
        rate: true
      }
    });

    // Generate JWT token
    const token = jwt.sign(
      { 
        id: doctorUser.id, 
        email: doctorUser.email, 
        doctorCode: doctorUser.doctorCode,
        role: 'doctor' 
      },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      data: {
        doctorUser: {
          id: doctorUser.id,
          email: doctorUser.email,
          doctorCode: doctorUser.doctorCode
        },
        doctor,
        token
      },
      message: 'Login successful'
    });
  } catch (error) {
    console.error('Error in doctor login:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to login'
    });
  }
};

// Get doctor dashboard data
const getDoctorDashboard = async (req, res) => {
  try {
    const { doctorCode } = req.user; // From JWT middleware
    
    if (!doctorCode) {
      return res.status(400).json({
        success: false,
        error: 'Doctor code not found in token'
      });
    }

    const [
      doctor,
      totalBookings,
      pendingBookings,
      approvedBookings,
      rejectedBookings,
      todayBookings,
      recentBookings
    ] = await Promise.all([
      prisma.doctor.findUnique({
        where: { code: doctorCode },
        include: {
          doctorTimings: true
        }
      }),
      prisma.booking.count({
        where: { doctorCode }
      }),
      prisma.booking.count({
        where: { doctorCode, status: 'pending' }
      }),
      prisma.booking.count({
        where: { doctorCode, status: 'approved' }
      }),
      prisma.booking.count({
        where: { doctorCode, status: 'rejected' }
      }),
      prisma.booking.count({
        where: {
          doctorCode,
          createdAt: {
            gte: new Date(new Date().setHours(0, 0, 0, 0))
          }
        }
      }),
      prisma.booking.findMany({
        where: { doctorCode },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: 5
      })
    ]);

    if (!doctor) {
      return res.status(404).json({
        success: false,
        error: 'Doctor not found'
      });
    }

    res.json({
      success: true,
      data: {
        doctor,
        stats: {
          total: totalBookings,
          pending: pendingBookings,
          approved: approvedBookings,
          rejected: rejectedBookings,
          today: todayBookings
        },
        recentBookings
      }
    });
  } catch (error) {
    console.error('Error fetching doctor dashboard:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch dashboard data'
    });
  }
};

module.exports = {
  doctorLogin,
  getDoctorDashboard
};