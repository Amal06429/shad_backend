const jwt = require('jsonwebtoken');

// Base authentication middleware
const authMiddleware = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ 
        success: false,
        error: 'No token provided' 
      });
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Attach user info to request
    req.user = decoded;
    
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(401).json({ 
      success: false,
      error: 'Invalid or expired token' 
    });
  }
};

// Admin role verification middleware
const adminAuth = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    return next();
  }
  
  return res.status(403).json({
    success: false,
    error: 'Access denied. Admin role required.'
  });
};

// Doctor role verification middleware
const doctorAuth = (req, res, next) => {
  if (req.user && req.user.role === 'doctor') {
    return next();
  }
  
  return res.status(403).json({
    success: false,
    error: 'Access denied. Doctor role required.'
  });
};

// User role verification middleware
const userAuth = (req, res, next) => {
  if (req.user && req.user.role === 'user') {
    return next();
  }
  
  return res.status(403).json({
    success: false,
    error: 'Access denied. User role required.'
  });
};

// Middleware to check if user can access their own data
const ownerOrAdmin = (req, res, next) => {
  const requestedUserId = parseInt(req.params.id || req.params.userId);
  const currentUserId = req.user.id;
  const userRole = req.user.role;
  
  if (userRole === 'admin' || currentUserId === requestedUserId) {
    return next();
  }
  
  return res.status(403).json({
    success: false,
    error: 'Access denied. You can only access your own data.'
  });
};

// Middleware to check if doctor can access their own data
const doctorOwnerOrAdmin = (req, res, next) => {
  const requestedDoctorCode = req.params.code;
  const currentDoctorCode = req.user.doctorCode;
  const userRole = req.user.role;
  
  if (userRole === 'admin' || currentDoctorCode === requestedDoctorCode) {
    return next();
  }
  
  return res.status(403).json({
    success: false,
    error: 'Access denied. You can only access your own data.'
  });
};

module.exports = {
  authMiddleware,
  adminAuth,
  doctorAuth,
  userAuth,
  ownerOrAdmin,
  doctorOwnerOrAdmin
};
