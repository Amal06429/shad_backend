const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Get hospital information
const getHospitalInfo = async (req, res) => {
  try {
    const hospitals = await prisma.hospitalInfo.findMany({
      orderBy: {
        id: 'asc'
      }
    });

    res.json({
      success: true,
      data: hospitals
    });
  } catch (error) {
    console.error('Error fetching hospital info:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch hospital information'
    });
  }
};

// Get hospital by ID
const getHospitalById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const hospital = await prisma.hospitalInfo.findUnique({
      where: { id: parseInt(id) }
    });

    if (!hospital) {
      return res.status(404).json({
        success: false,
        error: 'Hospital not found'
      });
    }

    res.json({
      success: true,
      data: hospital
    });
  } catch (error) {
    console.error('Error fetching hospital:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch hospital information'
    });
  }
};

module.exports = {
  getHospitalInfo,
  getHospitalById
};