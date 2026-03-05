# Django Model Data Access Guide 
## How to View Your Zinc Data Through SHADE System

Your Django models are perfectly integrated with the SHADE system! Here's how to access data from each model:

## 🏥 **1. HospitalInfo Model → `hms_hospital_info`**

### API Endpoints:
- **GET** `http://localhost:5001/api/hospitals` - View all hospital info
- **PowerShell**: `Invoke-RestMethod -Uri "http://localhost:5001/api/hospitals"`

### Fields Available:
- `firm_name` - Hospital/clinic name
- `address1` - Hospital address  
- `synced_at` - Last sync timestamp

---

## 👨‍⚕️ **2. Doctor Model → `hms_doctors`**

### API Endpoints:
- **GET** `http://localhost:5001/api/doctors` - View all doctors
- **GET** `http://localhost:5001/api/doctors/D001` - View specific doctor by code
- **PowerShell**: `Invoke-RestMethod -Uri "http://localhost:5001/api/doctors"`

### Fields Available:
- `code` - Doctor unique code (PRIMARY KEY)
- `name` - Doctor full name
- `rate` - Consultation fee
- `department` - Department code (links to Department model)
- `avg_con_time` - Average consultation time (minutes)
- `qualification` - Medical qualifications
- `synced_at` - Last sync timestamp

### Search & Filter:
- **By Department**: `http://localhost:5001/api/doctors?department=CARD`
- **By Name**: `http://localhost:5001/api/doctors?search=John`

---

## 🏢 **3. Department Model → `hms_department`**

### API Endpoints:
- **GET** `http://localhost:5001/api/doctors/departments` - View all departments
- **PowerShell**: `Invoke-RestMethod -Uri "http://localhost:5001/api/doctors/departments"`

### Fields Available:
- `code` - Department unique code (PRIMARY KEY)
- `name` - Department full name
- `synced_at` - Last sync timestamp

---

## ⏰ **4. DoctorTiming Model → `hms_doctorstiming`**

### API Access:
Currently integrated into doctor details. When you fetch a doctor, timing info is included automatically.

### Fields Available:
- `slno` - Serial number (PRIMARY KEY)
- `code` - Doctor code (links to Doctor model)
- `t1` - Start time (24-hour format, e.g., 9.0 = 9:00 AM)
- `t2` - End time (24-hour format, e.g., 17.0 = 5:00 PM)
- `synced_at` - Last sync timestamp

---

## 🔍 **5. Frontend Views**

### Admin Dashboard:
1. **Login**: http://localhost:5173 with admin@hospital.com / admin123
2. **Dashboard**: Shows statistics from all Django models
3. **Doctor Management**: Browse and manage doctors from `hms_doctors`
4. **Department Filter**: Filter by departments from `hms_department`

### User Portal:
1. **Browse Doctors**: View all doctors with department info
2. **Book Appointments**: Uses real doctor codes from Django models
3. **Department Filter**: Browse doctors by department

---

## 📊 **6. System Status & Debug**

### Check Table Status:
```powershell
Invoke-RestMethod -Uri "http://localhost:5001/api/zinc/status"
```
Shows:
- Table existence status
- Record counts for each Django model
- Last sync timestamps

### Health Check:
```powershell
Invoke-RestMethod -Uri "http://localhost:5001/api/health"
```

---

## 🗃️ **7. Sample Data for Testing**

If your tables are empty (waiting for Python Zinc tool), you can add test data:

1. **Connect to PostgreSQL**:
   ```sql
   psql -h localhost -U postgres -d DRS_UNITED_DB
   ```

2. **Run the SQL file**:
   ```sql
   \i c:/Projects/SHADE/shade_backend/test-zinc-data.sql
   ```

3. **Verify data**:
   ```powershell
   Invoke-RestMethod -Uri "http://localhost:5001/api/doctors"
   ```

---

## 🔄 **8. Real-time Integration**

Your SHADE system is **live-connected** to your Django models:

- ✅ **Python Zinc Tool** updates Django models  
- ✅ **PostgreSQL** stores the data in `hms_*` tables
- ✅ **Node.js API** reads real-time data from tables
- ✅ **React Frontend** displays current Django model data
- ✅ **Booking System** uses actual doctor codes

---

## 🚀 **Quick Test Commands**

```powershell
# Check if data exists
Invoke-RestMethod -Uri "http://localhost:5001/api/zinc/status"

# View hospitals (HospitalInfo model)
Invoke-RestMethod -Uri "http://localhost:5001/api/hospitals" 

# View doctors (Doctor model)
Invoke-RestMethod -Uri "http://localhost:5001/api/doctors"

# View departments (Department model)  
Invoke-RestMethod -Uri "http://localhost:5001/api/doctors/departments"

# View specific doctor with timing (Doctor + DoctorTiming models)
Invoke-RestMethod -Uri "http://localhost:5001/api/doctors/D001"
```

Your Django models are **fully integrated** and accessible through both API and frontend! 🎯