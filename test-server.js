// Test server without Prisma to check basic functionality
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Test route
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: 'SHADE Backend API is running',
    timestamp: new Date().toISOString()
  });
});

// Test login credentials
app.get('/api/test-credentials', (req, res) => {
  res.json({
    message: 'Login Credentials for Testing',
    accounts: {
      admin: {
        email: 'admin@hospital.com',
        password: 'admin123',
        note: 'Create this account first via POST /api/admin/auth/create'
      },
      doctor: {
        email: 'doctor@hospital.com',
        password: 'doctor123',
        note: 'Admin creates doctor accounts via the dashboard'
      },
      user: {
        email: 'patient@email.com',
        note: 'Users can register themselves, login only needs email for demo'
      }
    },
    setup_steps: [
      '1. Start the backend server',
      '2. Create admin account using POST /api/admin/auth/create',
      '3. Login as admin and create doctor accounts',
      '4. Users can register and book appointments'
    ]
  });
});

// Simple admin creation endpoint for initial setup
app.post('/api/create-initial-admin', async (req, res) => {
  try {
    // For testing without Prisma
    const hashedPassword = await bcrypt.hash('admin123', 10);
    
    res.json({
      success: true,
      message: 'This would create admin with email: admin@hospital.com, password: admin123',
      data: {
        email: 'admin@hospital.com',
        hashedPassword: hashedPassword,
        note: 'Use these credentials to login via the frontend'
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📋 Health check: http://localhost:${PORT}/api/health`);
  console.log(`🔑 Test credentials: http://localhost:${PORT}/api/test-credentials`);
  console.log('');
  console.log('=== LOGIN CREDENTIALS ===');
  console.log('Admin:');
  console.log('  Email: admin@hospital.com');
  console.log('  Password: admin123');
  console.log('');
  console.log('Doctor: (Created by admin)');
  console.log('  Email: doctor@hospital.com'); 
  console.log('  Password: doctor123');
  console.log('');
  console.log('User/Patient:');
  console.log('  Email: patient@email.com');
  console.log('  Password: (not required for demo)');
  console.log('==========================');
});