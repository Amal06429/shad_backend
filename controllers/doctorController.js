const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Get all doctors
const getAllDoctors = async (req, res) => {
  try {
    const { department, search } = req.query;
    
    const whereClause = {};
    
    if (department) {
      whereClause.department = department;
    }
    
    if (search) {
      whereClause.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { qualification: { contains: search, mode: 'insensitive' } }
      ];
    }

    const doctors = await prisma.doctor.findMany({
      where: whereClause,
      include: {
        doctorTimings: true,
        bookings: {
          where: {
            status: 'pending'
          },
          select: {
            id: true
          }
        }
      },
      orderBy: {
        name: 'asc'
      }
    });

    // Add booking count to each doctor
    const doctorsWithBookingCount = doctors.map(doctor => ({
      ...doctor,
      pendingBookings: doctor.bookings.length,
      bookings: undefined // Remove the bookings array to keep response clean
    }));

    res.json({
      success: true,
      data: doctorsWithBookingCount
    });
  } catch (error) {
    console.error('Error fetching doctors:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch doctors'
    });
  }
};

// Get doctor by code
const getDoctorByCode = async (req, res) => {
  try {
    const { code } = req.params;
    
    const doctor = await prisma.doctor.findUnique({
      where: { code },
      include: {
        doctorTimings: true,
        bookings: {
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
          orderBy: {
            createdAt: 'desc'
          }
        }
      }
    });

    if (!doctor) {
      return res.status(404).json({
        success: false,
        error: 'Doctor not found'
      });
    }

    res.json({
      success: true,
      data: doctor
    });
  } catch (error) {
    console.error('Error fetching doctor:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch doctor information'
    });
  }
};

// Get doctor's bookings by status
const getDoctorBookings = async (req, res) => {
  try {
    const { code } = req.params;
    const { status = 'all', page = 1, limit = 10 } = req.query;
    
    const whereClause = { doctorCode: code };
    
    if (status !== 'all') {
      whereClause.status = status;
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
    console.error('Error fetching doctor bookings:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch doctor bookings'
    });
  }
};

// Get departments
const getDepartments = async (req, res) => {
  try {
    const departments = await prisma.department.findMany({
      orderBy: {
        name: 'asc'
      }
    });

    res.json({
      success: true,
      data: departments
    });
  } catch (error) {
    console.error('Error fetching departments:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch departments'
    });
  }
};

module.exports = {
  getAllDoctors,
  getDoctorByCode,
  getDoctorBookings,
  getDepartments
};