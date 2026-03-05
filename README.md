# SHADE Backend

Node.js/Express backend API for the SHADE application.

## Project Structure

```
shade_backend/
├── config/
│   └── database.js          # PostgreSQL database configuration
├── controllers/
│   └── authController.js    # Authentication business logic
├── database/
│   └── schema.sql           # Database schema and tables
├── middleware/
│   └── authMiddleware.js    # JWT authentication middleware
├── models/
│   └── User.js              # User model for database queries
├── routes/
│   └── authRoutes.js        # Authentication API routes
├── .env                     # Environment variables (DO NOT COMMIT)
├── index.js                 # Main server entry point
├── package.json             # Dependencies and scripts
└── README.md                # This file
```

## Tech Stack

- **Node.js** - JavaScript runtime
- **Express** - Web framework
- **PostgreSQL** - Database
- **pg** - PostgreSQL client
- **dotenv** - Environment variable management
- **cors** - Cross-origin resource sharing
- **nodemon** - Development auto-reload

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Edit the `.env` file and update with your database credentials:

```env
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=shade_db
DB_USER=postgres
DB_PASSWORD=your_password
JWT_SECRET=your_secret_key
```

### 3. Setup Database

Create the PostgreSQL database and run the schema:

```bash
# Create database (using psql or pgAdmin)
createdb shade_db

# Run schema
psql -U postgres -d shade_db -f database/schema.sql
```

### 4. Start Development Server

```bash
npm run dev
```

Server will run on `http://localhost:5000`

## API Endpoints

### Health Check
- **GET** `/api/health` - Check if API is running

### Authentication
- **POST** `/api/auth/register` - Register new user
  ```json
  {
    "username": "john_doe",
    "email": "john@example.com",
    "password": "securepassword"
  }
  ```

- **POST** `/api/auth/login` - Login user
  ```json
  {
    "email": "john@example.com",
    "password": "securepassword"
  }
  ```

- **GET** `/api/auth/me` - Get current user (requires JWT token)
  - Header: `Authorization: Bearer <token>`

## Development Notes

- The authentication endpoints are placeholders and need to be fully implemented with:
  - Password hashing (bcrypt)
  - JWT token generation
  - Proper validation
  - Error handling

## Scripts

- `npm start` - Start production server
- `npm run dev` - Start development server with nodemon
- `npm test` - Run tests (not implemented yet)

## Security Notes

- Never commit the `.env` file to version control
- Change `JWT_SECRET` to a strong random string in production
- Always use HTTPS in production
- Implement rate limiting for authentication endpoints
