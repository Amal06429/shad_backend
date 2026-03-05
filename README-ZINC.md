# SHADE Hospital System with Zinc Integration

## Quick Start

1. Start the Zinc-integrated server:
```bash
npm run zinc
```

2. Create an admin account (first time):
```bash
curl -X POST http://localhost:5000/api/admin/auth/create \
  -H "Content-Type: application/json" \
  -d '{"name":"Admin","email":"admin@hospital.com","password":"admin123"}'
```

3. Open the frontend and login with:
   - **Email:** admin@hospital.com  
   - **Password:** admin123

## API Endpoints

### Health & Status
- `GET /api/health` - Server health check
- `GET /api/zinc/status` - Zinc database status and table info
- `GET /api/login-info` - Complete system information

### Real Zinc Data (from database)
- `GET /api/doctors` - All doctors from hms_doctors table
- `GET /api/doctors/departments` - All departments from hms_department table  
- `GET /api/hospitals` - Hospital info from hms_hospital_info table
- `GET /api/doctors/:code` - Specific doctor by code

### Admin Features
- `POST /api/admin/auth/create` - Create admin account
- `POST /api/admin/auth/login` - Admin login
- `GET /api/admin/dashboard` - Admin dashboard with real statistics
- `POST /api/admin/doctors/create-user` - Create doctor user account using real doctor codes
- `GET /api/admin/doctors/users` - List doctor users with real doctor info

### Doctor Features
- `POST /api/doctors/auth/login` - Doctor login
- `GET /api/doctors/auth/dashboard` - Doctor dashboard

### Patient/User Features  
- `POST /api/users/auth/register` - User registration
- `POST /api/users/auth/login` - User login (auto-creates account)

### Bookings
- `POST /api/bookings` - Create booking (uses real doctor data)
- `GET /api/bookings/admin/all` - Admin view all bookings
- `PATCH /api/bookings/admin/:id/status` - Update booking status
- `GET /api/bookings/user/:userId` - User's bookings

## Zinc Integration Features

✅ **Real Doctor Data** - Reads from `hms_doctors` table populated by Python Zinc tool  
✅ **Real Department Data** - Reads from `hms_department` table  
✅ **Real Hospital Data** - Reads from `hms_hospital_info` table  
✅ **Doctor Timing** - Access to `hms_doctorstiming` table  
✅ **Sync Status** - Monitor Zinc tool synchronization  
✅ **Fallback Mode** - Graceful handling if database is unavailable  

## Database Schema

The system connects to these Zinc-managed tables:
- `hms_hospital_info` - Hospital information
- `hms_doctors` - Doctor profiles and qualifications  
- `hms_department` - Medical departments
- `hms_doctorstiming` - Doctor availability schedules

## Environment Setup

Create `.env` file:
```env
JWT_SECRET=your-secret-key-here
DATABASE_URL=postgresql://postgres:12345@localhost:5432/DRS_UNITED_DB
```

## Data Flow

1. **Python Zinc Tool** → Updates PostgreSQL tables with hospital/doctor data
2. **Node.js API** → Reads real Zinc data for doctors/hospitals/departments  
3. **React Frontend** → Displays real Zinc data to users
4. **Application Logic** → Handles bookings, admin functions using real Zinc doctor codes

## Testing

Check Zinc integration:
```bash
curl http://localhost:5000/api/zinc/status
```

View sample doctor data:
```bash
curl http://localhost:5000/api/doctors | jq '.data[:3]'
```