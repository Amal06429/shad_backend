const db = require('../config/database');

// Register new user
const register = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    // Validate input
    if (!username || !email || !password) {
      return res.status(400).json({ 
        error: 'Please provide username, email, and password' 
      });
    }

    // TODO: Add password hashing with bcrypt
    // TODO: Check if user already exists
    // TODO: Insert user into database
    // TODO: Generate JWT token

    // Placeholder response
    res.status(201).json({ 
      message: 'User registration endpoint',
      data: { username, email }
    });

  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
};

// Login user
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({ 
        error: 'Please provide email and password' 
      });
    }

    // TODO: Find user by email
    // TODO: Verify password with bcrypt
    // TODO: Generate JWT token

    // Placeholder response
    res.status(200).json({ 
      message: 'Login endpoint',
      data: { email }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
};

// Get current user
const getCurrentUser = async (req, res) => {
  try {
    // TODO: Verify JWT token from Authorization header
    // TODO: Fetch user from database

    res.status(200).json({ 
      message: 'Get current user endpoint'
    });

  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to get user' });
  }
};

module.exports = {
  register,
  login,
  getCurrentUser,
};
