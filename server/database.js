const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const DATA_DIR = path.join(__dirname, 'data');
const BOOKINGS_FILE = path.join(DATA_DIR, 'bookings.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initialize files if they don't exist
function initFile(filePath, defaultData = []) {
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify(defaultData, null, 2));
  }
}

initFile(BOOKINGS_FILE);
initFile(USERS_FILE, [
  {
    id: 'admin-001',
    username: 'admin',
    password: '$2a$10$YourHashedPasswordHere',
    role: 'admin',
    createdAt: new Date().toISOString()
  }
]);

// Read data from file
function readData(filePath) {
  try {
    const data = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    return [];
  }
}

// Write data to file
function writeData(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

// Booking operations
const bookingsDB = {
  getAll() {
    return readData(BOOKINGS_FILE);
  },

  getById(id) {
    const bookings = this.getAll();
    return bookings.find(b => b.id === id);
  },

  create(bookingData) {
    const bookings = this.getAll();
    const newBooking = {
      id: uuidv4(),
      ...bookingData,
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    bookings.push(newBooking);
    writeData(BOOKINGS_FILE, bookings);
    return newBooking;
  },

  update(id, updates) {
    const bookings = this.getAll();
    const index = bookings.findIndex(b => b.id === id);
    if (index === -1) return null;
    
    bookings[index] = {
      ...bookings[index],
      ...updates,
      updatedAt: new Date().toISOString()
    };
    writeData(BOOKINGS_FILE, bookings);
    return bookings[index];
  },

  delete(id) {
    const bookings = this.getAll();
    const filtered = bookings.filter(b => b.id !== id);
    writeData(BOOKINGS_FILE, filtered);
    return filtered.length < bookings.length;
  },

  getByStatus(status) {
    const bookings = this.getAll();
    return bookings.filter(b => b.status === status);
  },

  getByDate(date) {
    const bookings = this.getAll();
    return bookings.filter(b => b.visitDate === date);
  },

  getStats() {
    const bookings = this.getAll();
    return {
      total: bookings.length,
      pending: bookings.filter(b => b.status === 'pending').length,
      approved: bookings.filter(b => b.status === 'approved').length,
      rejected: bookings.filter(b => b.status === 'rejected').length,
      completed: bookings.filter(b => b.status === 'completed').length,
      today: bookings.filter(b => {
        const today = new Date().toISOString().split('T')[0];
        return b.visitDate === today;
      }).length
    };
  }
};

// User operations
const usersDB = {
  getAll() {
    return readData(USERS_FILE);
  },

  getByUsername(username) {
    const users = this.getAll();
    return users.find(u => u.username === username);
  },

  create(userData) {
    const users = this.getAll();
    const newUser = {
      id: uuidv4(),
      ...userData,
      createdAt: new Date().toISOString()
    };
    users.push(newUser);
    writeData(USERS_FILE, users);
    return newUser;
  }
};

module.exports = { bookingsDB, usersDB };
