const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const { bookingsDB, usersDB, paidServicesDB } = require('./supabase');
const { createPaymentIntent, createCheckoutSession, handleWebhookEvent, stripe } = require('./stripe');

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// Middleware
app.use(cors());
app.use(express.json());

// Raw body for Stripe webhook
app.use('/api/webhook', express.raw({ type: 'application/json' }));

// Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// Admin middleware
const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};

// ===== AUTH ROUTES =====

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password required' });
    }

    const user = await usersDB.getByUsername(username);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Verify token
app.get('/api/auth/verify', authenticateToken, (req, res) => {
  res.json({ user: req.user });
});

// ===== BOOKING ROUTES =====

// Create new booking (public)
app.post('/api/bookings', async (req, res) => {
  try {
    const {
      fullName,
      email,
      phone,
      visitDate,
      visitTime,
      purpose,
      notes,
      numberOfVisitors,
      services
    } = req.body;

    // Validation
    if (!fullName || !email || !phone || !visitDate || !visitTime || !purpose) {
      return res.status(400).json({
        error: 'Missing required fields',
        required: ['fullName', 'email', 'phone', 'visitDate', 'visitTime', 'purpose']
      });
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    // Phone validation
    const phoneRegex = /^[\d\s\-\+\(\)]{10,}$/;
    if (!phoneRegex.test(phone)) {
      return res.status(400).json({ error: 'Invalid phone number' });
    }

    // Check if date is in the future
    const visitDateTime = new Date(`${visitDate}T${visitTime}`);
    const now = new Date();
    if (visitDateTime < now) {
      return res.status(400).json({ error: 'Visit date must be in the future' });
    }

    // Create booking
    const booking = await bookingsDB.create({
      fullName,
      email,
      phone,
      visitDate,
      visitTime,
      purpose,
      notes: notes || '',
      numberOfVisitors: parseInt(numberOfVisitors) || 1
    });

    // Handle paid services
    let paymentData = null;
    if (services && services.length > 0) {
      try {
        const paymentIntent = await createPaymentIntent(services, booking.id);
        
        // Create service records
        for (const service of services) {
          await paidServicesDB.create({
            bookingId: booking.id,
            serviceType: service,
            amount: service === 'private_car_pickup' ? 5.00 : 3.00,
            paymentIntentId: paymentIntent.paymentIntentId,
            paymentStatus: 'pending'
          });
        }

        paymentData = {
          clientSecret: paymentIntent.clientSecret,
          paymentIntentId: paymentIntent.paymentIntentId,
          amount: paymentIntent.amount,
          lineItems: paymentIntent.lineItems
        };
      } catch (paymentError) {
        console.error('Payment creation error:', paymentError);
        // Continue without payment - booking is still created
      }
    }

    res.status(201).json({
      message: 'Booking created successfully',
      booking,
      payment: paymentData
    });
  } catch (error) {
    console.error('Create booking error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create payment intent for existing booking
app.post('/api/bookings/:id/payment', async (req, res) => {
  try {
    const { id } = req.params;
    const { services } = req.body;

    const booking = await bookingsDB.getById(id);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (!services || services.length === 0) {
      return res.status(400).json({ error: 'No services selected' });
    }

    const paymentIntent = await createPaymentIntent(services, id);

    // Create service records
    for (const service of services) {
      await paidServicesDB.create({
        bookingId: id,
        serviceType: service,
        amount: service === 'private_car_pickup' ? 5.00 : 3.00,
        paymentIntentId: paymentIntent.paymentIntentId,
        paymentStatus: 'pending'
      });
    }

    res.json({
      clientSecret: paymentIntent.clientSecret,
      paymentIntentId: paymentIntent.paymentIntentId,
      amount: paymentIntent.amount,
      lineItems: paymentIntent.lineItems
    });
  } catch (error) {
    console.error('Payment intent error:', error);
    res.status(500).json({ error: error.message || 'Failed to create payment' });
  }
});

// Get all bookings (admin only)
app.get('/api/bookings', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { status, date, search } = req.query;
    let bookings = await bookingsDB.getAll();

    // Filter by status
    if (status && status !== 'all') {
      bookings = bookings.filter(b => b.status === status);
    }

    // Filter by date
    if (date) {
      bookings = bookings.filter(b => b.visit_date === date);
    }

    // Search
    if (search) {
      const searchLower = search.toLowerCase();
      bookings = bookings.filter(b =>
        b.full_name.toLowerCase().includes(searchLower) ||
        b.email.toLowerCase().includes(searchLower) ||
        b.phone.includes(search)
      );
    }

    res.json(bookings);
  } catch (error) {
    console.error('Get bookings error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get booking by ID (admin only)
app.get('/api/bookings/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const booking = await bookingsDB.getById(req.params.id);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    // Get paid services for this booking
    const paidServices = await paidServicesDB.getByBookingId(booking.id);

    res.json({ ...booking, paid_services: paidServices });
  } catch (error) {
    console.error('Get booking error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update booking status (admin only)
app.patch('/api/bookings/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { status, admin_notes } = req.body;
    const booking = await bookingsDB.getById(req.params.id);

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    const updates = {};
    if (status && ['pending', 'approved', 'rejected', 'completed'].includes(status)) {
      updates.status = status;
    }
    if (admin_notes !== undefined) {
      updates.admin_notes = admin_notes;
    }

    const updatedBooking = await bookingsDB.update(req.params.id, updates);
    res.json({
      message: 'Booking updated successfully',
      booking: updatedBooking
    });
  } catch (error) {
    console.error('Update booking error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete booking (admin only)
app.delete('/api/bookings/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const booking = await bookingsDB.getById(req.params.id);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    await bookingsDB.delete(req.params.id);
    res.json({ message: 'Booking deleted successfully' });
  } catch (error) {
    console.error('Delete booking error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get booking statistics (admin only)
app.get('/api/stats', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const stats = await bookingsDB.getStats();
    res.json(stats);
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get today's bookings (admin only)
app.get('/api/bookings/today/all', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const bookings = await bookingsDB.getByDate(today);
    res.json(bookings);
  } catch (error) {
    console.error('Get today bookings error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ===== STRIPE WEBHOOK =====

app.post('/api/webhook', async (req, res) => {
  const sig = req.headers['stripe-signature'];
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Handle the event
  const result = await handleWebhookEvent(event);
  
  if (result) {
    if (result.type === 'payment_success') {
      await paidServicesDB.updatePaymentStatus(result.paymentIntentId, 'succeeded');
    } else if (result.type === 'payment_failed') {
      await paidServicesDB.updatePaymentStatus(result.paymentIntentId, 'failed');
    }
  }

  res.json({ received: true });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    database: 'supabase',
    payment: 'stripe'
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`API available at http://localhost:${PORT}/api`);
  console.log(`Database: Supabase (PostgreSQL)`);
  console.log(`Payments: Stripe`);
});

module.exports = app;
