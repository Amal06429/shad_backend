const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authMiddleware, adminAuth } = require('../middleware/authMiddleware');

// Admin authentication
router.post('/auth/login', adminController.adminLogin);
router.post('/auth/create', adminController.createAdmin); // For initial setup

// Protected admin routes
router.get('/dashboard', authMiddleware, adminAuth, adminController.getDashboardStats);
router.post('/doctors/create-user', authMiddleware, adminAuth, adminController.createDoctorUser);
router.get('/doctors/users', authMiddleware, adminAuth, adminController.getDoctorUsers);

module.exports = router;