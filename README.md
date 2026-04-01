# EstateVis - Estate Visitation Booking System

A full-stack web application for booking and managing estate visitations. Built with React, TypeScript, Express, and a JSON-based database.

## Features

- **Visitor Booking Form**: Easy-to-use form for visitors to schedule their visits
- **Admin Dashboard**: Comprehensive dashboard for managing all bookings
- **Booking Status Tracking**: Track bookings through pending, approved, rejected, and completed states
- **Real-time Statistics**: View booking statistics and today's visits
- **Search & Filter**: Search bookings by name, email, or phone; filter by status
- **Secure Authentication**: JWT-based authentication for admin access

## Tech Stack

### Frontend
- React 19 + TypeScript
- Vite (build tool)
- Tailwind CSS 3.4
- shadcn/ui components
- date-fns (date formatting)

### Backend
- Express.js
- JSON file-based database
- JWT authentication
- bcryptjs (password hashing)

## Getting Started

### Prerequisites
- Node.js 20+
- npm

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
# Start backend only
npm run server

# Start frontend only
npm run dev

# Start both (requires concurrently)
npm run dev:full
```

3. Open your browser and navigate to `http://localhost:5173`

### Default Admin Credentials
- Username: `admin`
- Password: `admin`

## Production Deployment

### Build the Frontend
```bash
npm run build
```

### Start Production Server
```bash
npm start
```

The server will serve the built frontend from the `dist` folder and run on port 3001 (or the port specified in the `PORT` environment variable).

### Environment Variables
- `PORT`: Server port (default: 3001)
- `JWT_SECRET`: Secret key for JWT tokens (default: 'your-secret-key-change-in-production')
- `NODE_ENV`: Set to 'production' for production mode

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login with credentials
- `GET /api/auth/verify` - Verify JWT token

### Bookings
- `POST /api/bookings` - Create a new booking (public)
- `GET /api/bookings` - Get all bookings (admin only)
- `GET /api/bookings/:id` - Get booking by ID (admin only)
- `PATCH /api/bookings/:id` - Update booking status (admin only)
- `DELETE /api/bookings/:id` - Delete booking (admin only)

### Statistics
- `GET /api/stats` - Get booking statistics (admin only)
- `GET /api/bookings/today/all` - Get today's bookings (admin only)

## Project Structure

```
├── server/
│   ├── index.js          # Express server
│   ├── database.js       # Database operations
│   └── data/             # JSON data files
├── src/
│   ├── components/       # React components
│   ├── hooks/            # Custom React hooks
│   ├── types/            # TypeScript types
│   ├── App.tsx           # Main app component
│   └── main.tsx          # Entry point
├── dist/                 # Built frontend files
└── package.json
```

## Database

The application uses a simple JSON file-based database stored in `server/data/`:
- `bookings.json` - Stores all booking records
- `users.json` - Stores admin user accounts

This makes the application easy to deploy without requiring a separate database server. For production use with high traffic, consider migrating to a proper database like PostgreSQL or MongoDB.

## License

MIT
