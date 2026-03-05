// Script to create initial admin account
require('dotenv').config();
const bcrypt = require('bcryptjs');

// Simple database test without Prisma dependency
async function createInitialAdmin() {
  console.log('🔑 SHADE Hospital System - Initial Setup');
  console.log('=========================================');
  
  try {
    // Test environment variables
    console.log('✅ Environment check:');
    console.log(`   PORT: ${process.env.PORT || 5000}`);
    console.log(`   JWT_SECRET: ${process.env.JWT_SECRET ? '***configured***' : '❌ MISSING'}`);
    console.log(`   DATABASE_URL: ${process.env.DATABASE_URL ? '***configured***' : '❌ MISSING'}`);
    console.log('');
    
    // Generate admin password hash
    const adminPassword = 'admin123';
    const hashedPassword = await bcrypt.hash(adminPassword, 10);
    
    console.log('🔐 Initial Admin Credentials:');
    console.log(`   Email: admin@hospital.com`);
    console.log(`   Password: ${adminPassword}`);
    console.log(`   Hashed: ${hashedPassword.substring(0, 20)}...`);
    console.log('');
    
    console.log('📋 Next Steps:');
    console.log('1. Ensure PostgreSQL is running');
    console.log('2. Update DATABASE_URL in .env if needed');
    console.log('3. Create admin account via API call:');
    console.log('');
    console.log('   POST http://localhost:5000/api/admin/auth/create');
    console.log('   {');
    console.log('     "name": "System Administrator",');
    console.log('     "email": "admin@hospital.com",');
    console.log(`     "password": "${adminPassword}"`);
    console.log('   }');
    console.log('');
    
    console.log('🚀 Start the app:');
    console.log('   Backend: npm start');
    console.log('   Frontend: npm run dev (in shade_demo_frontend folder)');
    console.log('');
    
    console.log('🌐 Access:');
    console.log('   API: http://localhost:5000');
    console.log('   App: http://localhost:5173');
    
  } catch (error) {
    console.error('❌ Setup error:', error.message);
  }
}

// Test different login scenarios
function showLoginExamples() {
  console.log('');
  console.log('🎭 LOGIN EXAMPLES:');
  console.log('==================');
  
  console.log('👑 ADMIN LOGIN:');
  console.log('   Email: admin@hospital.com');
  console.log('   Password: admin123');
  console.log('   Access: Full system control');
  console.log('');
  
  console.log('👨‍⚕️ DOCTOR LOGIN:');
  console.log('   Email: [created by admin]');
  console.log('   Password: [set by admin]');
  console.log('   Access: Own bookings only');
  console.log('');
  
  console.log('🏥 PATIENT LOGIN:');
  console.log('   Email: any valid email');
  console.log('   Password: [not required for demo]');
  console.log('   Access: Book appointments');
}

// Run the setup
createInitialAdmin();
showLoginExamples();