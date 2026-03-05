const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authMiddleware, adminAuth, userAuth } = require('../middleware/authMiddleware');

// Public routes
router.post('/auth/register', userController.createUser);
router.post('/auth/login', userController.userLogin);

// Protected user routes
router.get('/:id', authMiddleware, userAuth, userController.getUserById);
router.patch('/:id', authMiddleware, userAuth, userController.updateUser);

// Admin routes for user management  
router.get('/admin/all', authMiddleware, adminAuth, userController.getAllUsers);

module.exports = router;