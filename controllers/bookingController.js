const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Create a new booking
const createBooking = async (req, res) => {
  try {
    const { userId, doctorCode, bookingDate, notes } = req.body;
    
    // Validate required fields
    if (!userId || !doctorCode || !bookingDate) {
      return res.status(400).json({
        success: false,
        error: 'User ID, doctor code, and booking date are required'
      });
    }

    // Check if doctor exists
    const doctor = await prisma.doctor.findUnique({
      where: { code: doctorCode }
    });

    if (!doctor) {
      return res.status(404).json({
        success: false,
        error: 'Doctor not found'
      });
    }

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: parseInt(userId) }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Create booking
    const booking = await prisma.booking.create({
      data: {
        userId: parseInt(userId),
        doctorCode,
        bookingDate: new Date(bookingDate),
        notes: notes || null,
        status: 'pending'
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true
          }
        },
        doctor: {
          select: {
            code: true,
            name: true,
            rate: true,
            qualification: true
          }
        }
      }
    });

    res.status(201).json({
      success: true,
      data: booking,
      message: 'Booking created successfully. Waiting for approval.'
    });
  } catch (error) {
    console.error('Error creating booking:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create booking'
    });
  }
};

// Get all bookings (for admin)
const getAllBookings = async (req, res) => {
  try {
    const { status = 'all', page = 1, limit = 20, doctorCode } = req.query;
    
    const whereClause = {};
    
    if (status !== 'all') {
      whereClause.status = status;
    }
    
    if (doctorCode) {
      whereClause.doctorCode = doctorCode;
    }

    const [bookings, total] = await Promise.all([
      prisma.booking.findMany({
        where: whereClause,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true
            }
          },
          doctor: {
            select: {
              code: true,
              name: true,
              rate: true,
              qualification: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        },
        skip: (parseInt(page) - 1) * parseInt(limit),
        take: parseInt(limit)
      }),
      prisma.booking.count({
        where: whereClause
      })
    ]);

    res.json({
      success: true,
      data: {
        bookings,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });
  } catch (error) {
    console.error('Error fetching bookings:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch bookings'
    });
  }
};

// Update booking status (for admin approval/rejection)
const updateBookingStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;
    
    // Validate status
    if (!['approved', 'rejected', 'pending'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Status must be approved, rejected, or pending'
      });
    }

    const booking = await prisma.booking.findUnique({
      where: { id: parseInt(id) }
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        error: 'Booking not found'
      });
    }

    const updatedBooking = await prisma.booking.update({
      where: { id: parseInt(id) },
      data: {
        status,
        notes: notes || booking.notes
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true
          }
        },
        doctor: {
          select: {
            code: true,
            name: true,
            rate: true,
            qualification: true
          }
        }
      }
    });

    res.json({
      success: true,
      data: updatedBooking,
      message: `Booking ${status} successfully`
    });
  } catch (error) {
    console.error('Error updating booking:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update booking'
    });
  }
};

// Get user bookings
const getUserBookings = async (req, res) => {
  try {
    const { userId } = req.params;
    const { status = 'all', page = 1, limit = 10 } = req.query;
    
    const whereClause = { userId: parseInt(userId) };
    
    if (status !== 'all') {
      whereClause.status = status;
    }

    const [bookings, total] = await Promise.all([
      prisma.booking.findMany({
        where: whereClause,
        include: {
          doctor: {
            select: {
              code: true,
              name: true,
              rate: true,
              qualification: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        },
        skip: (parseInt(page) - 1) * parseInt(limit),
        take: parseInt(limit)
      }),
      prisma.booking.count({
        where: whereClause
      })
    ]);

    res.json({
      success: true,
      data: {
        bookings,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });
  } catch (error) {
    console.error('Error fetching user bookings:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch user bookings'
    });
  }
};

// Get booking statistics (for dashboard)
const getBookingStats = async (req, res) => {
  try {
    const [
      totalBookings,
      pendingBookings,
      approvedBookings,
      rejectedBookings,
      todayBookings
    ] = await Promise.all([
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
      })
    ]);

    res.json({
      success: true,
      data: {
        total: totalBookings,
        pending: pendingBookings,
        approved: approvedBookings,
        rejected: rejectedBookings,
        today: todayBookings
      }
    });
  } catch (error) {
    console.error('Error fetching booking stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch booking statistics'
    });
  }
};

module.exports = {
  createBooking,
  getAllBookings,
  updateBookingStatus,
  getUserBookings,
  getBookingStats
};