const express = require('express');
const router = express.Router();
const hospitalController = require('../controllers/hospitalController');
const authMiddleware = require('../middleware/authMiddleware');

// Get all hospital information - public access
router.get('/', hospitalController.getHospitalInfo);

// Get hospital by ID - public access
router.get('/:id', hospitalController.getHospitalById);

module.exports = router;