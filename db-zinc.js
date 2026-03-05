// Direct PostgreSQL connection to read Zinc tool data
const { Pool } = require('pg');

// Create PostgreSQL connection pool
const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'DRS_UNITED_DB',
  user: 'postgres',
  password: '12345', // Hardcoded string password for testing
  ssl: false // Set to true if using SSL
});

// Test database connection
const testConnection = async () => {
  try {
    const client = await pool.connect();
    console.log('✅ Connected to PostgreSQL database');
    client.release();
    return true;
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    return false;
  }
};

// Get hospital information from Zinc data
const getHospitalInfo = async () => {
  const client = await pool.connect();
  try {
    const result = await client.query(`
      SELECT * FROM hms_hospital_info 
      ORDER BY id
    `);
    return result.rows;
  } catch (error) {
    console.error('Error fetching hospital info:', error);
    return [];
  } finally {
    client.release();
  }
};

// Get doctors from Zinc data
const getDoctors = async (filters = {}) => {
  const client = await pool.connect();
  try {
    let query = `
      SELECT 
        code,
        name,
        rate,
        department,
        avg_con_time,
        qualification,
        synced_at
      FROM hms_doctors 
      WHERE 1=1
    `;
    
    const params = [];
    let paramIndex = 1;
    
    if (filters.department) {
      query += ` AND department = $${paramIndex}`;
      params.push(filters.department);
      paramIndex++;
    }
    
    if (filters.search) {
      query += ` AND (name ILIKE $${paramIndex} OR qualification ILIKE $${paramIndex})`;
      params.push(`%${filters.search}%`);
      paramIndex++;
    }
    
    query += ` ORDER BY name`;
    
    const result = await client.query(query, params);
    return result.rows;
  } catch (error) {
    console.error('Error fetching doctors:', error);
    return [];
  } finally {
    client.release();
  }
};

// Get doctor by code
const getDoctorByCode = async (code) => {
  const client = await pool.connect();
  try {
    const doctorResult = await client.query(`
      SELECT 
        code,
        name,
        rate,
        department,
        avg_con_time,
        qualification,
        synced_at
      FROM hms_doctors 
      WHERE code = $1
    `, [code]);
    
    if (doctorResult.rows.length === 0) {
      return null;
    }
    
    const doctor = doctorResult.rows[0];
    
    // Get doctor timings
    const timingsResult = await client.query(`
      SELECT slno, code, t1, t2, synced_at
      FROM hms_doctorstiming 
      WHERE code = $1
      ORDER BY slno
    `, [code]);
    
    doctor.timings = timingsResult.rows;
    
    return doctor;
  } catch (error) {
    console.error('Error fetching doctor by code:', error);
    return null;
  } finally {
    client.release();
  }
};

// Get departments from Zinc data
const getDepartments = async () => {
  const client = await pool.connect();
  try {
    const result = await client.query(`
      SELECT code, name, synced_at
      FROM hms_department 
      ORDER BY name
    `);
    return result.rows;
  } catch (error) {
    console.error('Error fetching departments:', error);
    return [];
  } finally {
    client.release();
  }
};

// Get doctor timings
const getDoctorTimings = async (doctorCode = null) => {
  const client = await pool.connect();
  try {
    let query = `
      SELECT dt.slno, dt.code, dt.t1, dt.t2, dt.synced_at, d.name as doctor_name
      FROM hms_doctorstiming dt
      LEFT JOIN hms_doctors d ON dt.code = d.code
    `;
    
    const params = [];
    if (doctorCode) {
      query += ` WHERE dt.code = $1`;
      params.push(doctorCode);
    }
    
    query += ` ORDER BY dt.slno`;
    
    const result = await client.query(query, params);
    return result.rows;
  } catch (error) {
    console.error('Error fetching doctor timings:', error);
    return [];
  } finally {
    client.release();
  }
};

// Check if tables exist
const checkZincTables = async () => {
  const client = await pool.connect();
  try {
    const tables = ['hms_hospital_info', 'hms_doctors', 'hms_doctorstiming', 'hms_department'];
    const results = {};
    
    for (const table of tables) {
      try {
        const result = await client.query(`
          SELECT COUNT(*) as count 
          FROM ${table}
        `);
        results[table] = {
          exists: true,
          count: parseInt(result.rows[0].count)
        };
      } catch (error) {
        results[table] = {
          exists: false,
          error: error.message
        };
      }
    }
    
    return results;
  } finally {
    client.release();
  }
};

// Get Zinc sync status
const getZincSyncStatus = async () => {
  const client = await pool.connect();
  try {
    const queries = [
      { name: 'Hospital Info', query: 'SELECT COUNT(*) as count, MAX(synced_at) as last_sync FROM hms_hospital_info' },
      { name: 'Doctors', query: 'SELECT COUNT(*) as count, MAX(synced_at) as last_sync FROM hms_doctors' },
      { name: 'Doctor Timings', query: 'SELECT COUNT(*) as count, MAX(synced_at) as last_sync FROM hms_doctorstiming' },
      { name: 'Departments', query: 'SELECT COUNT(*) as count, MAX(synced_at) as last_sync FROM hms_department' }
    ];
    
    const status = {};
    
    for (const { name, query } of queries) {
      try {
        const result = await client.query(query);
        status[name] = result.rows[0];
      } catch (error) {
        status[name] = { error: error.message };
      }
    }
    
    return status;
  } finally {
    client.release();
  }
};

// Close pool connection
const closeConnection = async () => {
  await pool.end();
  console.log('🔌 Database connection pool closed');
};

module.exports = {
  testConnection,
  getHospitalInfo,
  getDoctors,
  getDoctorByCode,
  getDepartments,
  getDoctorTimings,
  checkZincTables,
  getZincSyncStatus,
  closeConnection,
  pool
};