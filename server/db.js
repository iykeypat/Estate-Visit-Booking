const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');

const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'estatevis.db');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Create database connection
const db = new Database(DB_PATH);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');

// Initialize database tables
function initDatabase() {
  // Create bookings table
  db.exec(`
    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      visit_date TEXT NOT NULL,
      visit_time TEXT NOT NULL,
      purpose TEXT NOT NULL,
      notes TEXT,
      number_of_visitors INTEGER DEFAULT 1,
      status TEXT DEFAULT 'pending',
      admin_notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create users table
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'user',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create index for faster queries
  db.exec(`CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status)`);
  db.exec(`CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(visit_date)`);
  db.exec(`CREATE INDEX IF NOT EXISTS idx_bookings_email ON bookings(email)`);

  // Insert default admin user if not exists
  const adminExists = db.prepare('SELECT * FROM users WHERE username = ?').get('admin');
  if (!adminExists) {
    const hashedPassword = bcrypt.hashSync('admin', 10);
    db.prepare(`
      INSERT INTO users (id, username, password, role)
      VALUES (?, ?, ?, ?)
    `).run('admin-001', 'admin', hashedPassword, 'admin');
    console.log('Default admin user created');
  }

  console.log('Database initialized successfully');
}

// Initialize database
initDatabase();

// Booking operations
const bookingsDB = {
  getAll() {
    const stmt = db.prepare('SELECT * FROM bookings ORDER BY created_at DESC');
    const rows = stmt.all();
    return rows.map(row => this.formatBooking(row));
  },

  getById(id) {
    const stmt = db.prepare('SELECT * FROM bookings WHERE id = ?');
    const row = stmt.get(id);
    return row ? this.formatBooking(row) : null;
  },

  create(bookingData) {
    const id = require('crypto').randomUUID();
    const now = new Date().toISOString();
    
    const stmt = db.prepare(`
      INSERT INTO bookings (
        id, full_name, email, phone, visit_date, visit_time,
        purpose, notes, number_of_visitors, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      id,
      bookingData.fullName,
      bookingData.email,
      bookingData.phone,
      bookingData.visitDate,
      bookingData.visitTime,
      bookingData.purpose,
      bookingData.notes || '',
      bookingData.numberOfVisitors || 1,
      'pending',
      now,
      now
    );

    return this.getById(id);
  },

  update(id, updates) {
    const allowedFields = ['status', 'admin_notes'];
    const setClauses = [];
    const values = [];

    for (const [key, value] of Object.entries(updates)) {
      if (allowedFields.includes(key)) {
        setClauses.push(`${key} = ?`);
        values.push(value);
      }
    }

    if (setClauses.length === 0) return null;

    values.push(new Date().toISOString());
    values.push(id);

    const stmt = db.prepare(`
      UPDATE bookings 
      SET ${setClauses.join(', ')}, updated_at = ?
      WHERE id = ?
    `);

    const result = stmt.run(...values);
    
    if (result.changes === 0) return null;
    return this.getById(id);
  },

  delete(id) {
    const stmt = db.prepare('DELETE FROM bookings WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  },

  getByStatus(status) {
    const stmt = db.prepare('SELECT * FROM bookings WHERE status = ? ORDER BY created_at DESC');
    const rows = stmt.all(status);
    return rows.map(row => this.formatBooking(row));
  },

  getByDate(date) {
    const stmt = db.prepare('SELECT * FROM bookings WHERE visit_date = ? ORDER BY visit_time');
    const rows = stmt.all(date);
    return rows.map(row => this.formatBooking(row));
  },

  search(searchTerm) {
    const stmt = db.prepare(`
      SELECT * FROM bookings 
      WHERE full_name LIKE ? OR email LIKE ? OR phone LIKE ?
      ORDER BY created_at DESC
    `);
    const likeTerm = `%${searchTerm}%`;
    const rows = stmt.all(likeTerm, likeTerm, likeTerm);
    return rows.map(row => this.formatBooking(row));
  },

  getStats() {
    const totalStmt = db.prepare('SELECT COUNT(*) as count FROM bookings');
    const pendingStmt = db.prepare("SELECT COUNT(*) as count FROM bookings WHERE status = 'pending'");
    const approvedStmt = db.prepare("SELECT COUNT(*) as count FROM bookings WHERE status = 'approved'");
    const rejectedStmt = db.prepare("SELECT COUNT(*) as count FROM bookings WHERE status = 'rejected'");
    const completedStmt = db.prepare("SELECT COUNT(*) as count FROM bookings WHERE status = 'completed'");
    
    const today = new Date().toISOString().split('T')[0];
    const todayStmt = db.prepare('SELECT COUNT(*) as count FROM bookings WHERE visit_date = ?');

    return {
      total: totalStmt.get().count,
      pending: pendingStmt.get().count,
      approved: approvedStmt.get().count,
      rejected: rejectedStmt.get().count,
      completed: completedStmt.get().count,
      today: todayStmt.get(today).count
    };
  },

  formatBooking(row) {
    return {
      id: row.id,
      fullName: row.full_name,
      email: row.email,
      phone: row.phone,
      visitDate: row.visit_date,
      visitTime: row.visit_time,
      purpose: row.purpose,
      notes: row.notes,
      numberOfVisitors: row.number_of_visitors,
      status: row.status,
      adminNotes: row.admin_notes,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }
};

// User operations
const usersDB = {
  getAll() {
    const stmt = db.prepare('SELECT id, username, role, created_at FROM users');
    return stmt.all();
  },

  getById(id) {
    const stmt = db.prepare('SELECT * FROM users WHERE id = ?');
    return stmt.get(id);
  },

  getByUsername(username) {
    const stmt = db.prepare('SELECT * FROM users WHERE username = ?');
    return stmt.get(username);
  },

  create(userData) {
    const id = require('crypto').randomUUID();
    const hashedPassword = bcrypt.hashSync(userData.password, 10);
    
    const stmt = db.prepare(`
      INSERT INTO users (id, username, password, role)
      VALUES (?, ?, ?, ?)
    `);

    stmt.run(id, userData.username, hashedPassword, userData.role || 'user');
    return this.getById(id);
  },

  updatePassword(id, newPassword) {
    const hashedPassword = bcrypt.hashSync(newPassword, 10);
    const stmt = db.prepare('UPDATE users SET password = ? WHERE id = ?');
    const result = stmt.run(hashedPassword, id);
    return result.changes > 0;
  },

  delete(id) {
    const stmt = db.prepare('DELETE FROM users WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }
};

module.exports = { db, bookingsDB, usersDB };
