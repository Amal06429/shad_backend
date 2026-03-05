const express = require('express');
const router = express.Router();
const doctorController = require('../controllers/doctorController');
const doctorAuthController = require('../controllers/doctorAuthController');
const { authMiddleware, doctorAuth } = require('../middleware/authMiddleware');

// Public routes
router.get('/', doctorController.getAllDoctors);
router.get('/departments', doctorController.getDepartments);
router.get('/:code', doctorController.getDoctorByCode);

// Doctor authentication
router.post('/auth/login', doctorAuthController.doctorLogin);

// Protected doctor routes
router.get('/auth/dashboard', authMiddleware, doctorAuth, doctorAuthController.getDoctorDashboard);
router.get('/:code/bookings', authMiddleware, doctorController.getDoctorBookings);

module.exports = router;