const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const { authMiddleware, adminAuth, userAuth } = require('../middleware/authMiddleware');

// Public routes (for user booking creation)
router.post('/', bookingController.createBooking);

// Admin routes
router.get('/admin/all', authMiddleware, adminAuth, bookingController.getAllBookings);
router.patch('/admin/:id/status', authMiddleware, adminAuth, bookingController.updateBookingStatus);
router.get('/admin/stats', authMiddleware, adminAuth, bookingController.getBookingStats);

// User routes
router.get('/user/:userId', authMiddleware, userAuth, bookingController.getUserBookings);

module.exports = router;