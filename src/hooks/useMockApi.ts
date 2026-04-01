// Mock API for static deployment - uses localStorage for data persistence
import type { Booking, BookingStats, User, PaidService } from '@/types';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Generate unique ID
const generateId = () => Math.random().toString(36).substring(2, 15);

// Get bookings from localStorage
const getBookings = (): Booking[] => {
  const data = localStorage.getItem('estatevis_bookings');
  return data ? JSON.parse(data) : [];
};

// Save bookings to localStorage
const saveBookings = (bookings: Booking[]) => {
  localStorage.setItem('estatevis_bookings', JSON.stringify(bookings));
};

// Get users from localStorage
const getUsers = (): User[] => {
  const data = localStorage.getItem('estatevis_users');
  if (data) return JSON.parse(data);
  
  // Initialize with default admin
  const defaultUsers = [
    { id: 'admin-001', username: 'admin', password: 'admin', role: 'admin' as const }
  ];
  localStorage.setItem('estatevis_users', JSON.stringify(defaultUsers));
  return defaultUsers;
};

// Mock API functions
export const mockApi = {
  // Auth
  async login(username: string, password: string) {
    await delay(500);
    const users = getUsers();
    const user = users.find(u => u.username === username && (u as any).password === password);
    
    if (!user) {
      throw new Error('Invalid credentials');
    }
    
    const token = 'mock-jwt-token-' + generateId();
    localStorage.setItem('estatevis_token', token);
    localStorage.setItem('estatevis_user', JSON.stringify({
      id: user.id,
      username: user.username,
      role: user.role
    }));
    
    return {
      token,
      user: { id: user.id, username: user.username, role: user.role }
    };
  },

  async verifyToken() {
    await delay(200);
    const token = localStorage.getItem('estatevis_token');
    const userStr = localStorage.getItem('estatevis_user');
    
    if (!token || !userStr) {
      throw new Error('Not authenticated');
    }
    
    return { user: JSON.parse(userStr) };
  },

  async logout() {
    localStorage.removeItem('estatevis_token');
    localStorage.removeItem('estatevis_user');
  },

  // Bookings
  async createBooking(bookingData: any) {
    await delay(500);
    const bookings = getBookings();
    
    // Check for duplicates
    const duplicate = bookings.find(
      b => b.email === bookingData.email && 
           b.visit_date === bookingData.visitDate && 
           b.visit_time === bookingData.visitTime
    );
    
    if (duplicate) {
      throw new Error('You already have a booking for this date and time');
    }
    
    // Create paid services if any
    const paidServices: PaidService[] = [];
    if (bookingData.services && bookingData.services.length > 0) {
      for (const serviceType of bookingData.services) {
        paidServices.push({
          id: generateId(),
          booking_id: '', // Will be set after booking creation
          service_type: serviceType,
          amount: serviceType === 'private_car_pickup' ? 5.00 : 3.00,
          payment_status: 'pending',
          created_at: new Date().toISOString()
        });
      }
    }

    const newBooking: Booking = {
      id: generateId(),
      full_name: bookingData.fullName,
      email: bookingData.email,
      phone: bookingData.phone,
      visit_date: bookingData.visitDate,
      visit_time: bookingData.visitTime,
      purpose: bookingData.purpose,
      notes: bookingData.notes || '',
      number_of_visitors: bookingData.numberOfVisitors || 1,
      status: 'pending',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      paid_services: paidServices.map(s => ({ ...s, booking_id: '' })) // Will be updated
    };

    // Update booking_id for paid services
    if (newBooking.paid_services) {
      newBooking.paid_services = newBooking.paid_services.map(s => ({
        ...s,
        booking_id: newBooking.id
      }));
    }
    
    bookings.push(newBooking);
    saveBookings(bookings);
    
    return { booking: newBooking, message: 'Booking created successfully' };
  },

  async getBookings(filters?: { status?: string; search?: string }) {
    await delay(300);
    let bookings = getBookings();
    
    if (filters?.status && filters.status !== 'all') {
      bookings = bookings.filter(b => b.status === filters.status);
    }
    
    if (filters?.search) {
      const searchLower = filters.search.toLowerCase();
      bookings = bookings.filter(b =>
        b.full_name.toLowerCase().includes(searchLower) ||
        b.email.toLowerCase().includes(searchLower) ||
        b.phone.includes(filters.search!)
      );
    }
    
    return bookings.sort((a, b) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  },

  async getBookingById(id: string) {
    await delay(200);
    const bookings = getBookings();
    return bookings.find(b => b.id === id);
  },

  async updateBookingStatus(id: string, status: string, adminNotes?: string) {
    await delay(300);
    const bookings = getBookings();
    const index = bookings.findIndex(b => b.id === id);
    
    if (index === -1) {
      throw new Error('Booking not found');
    }
    
    bookings[index] = {
      ...bookings[index],
      status: status as any,
      admin_notes: adminNotes || bookings[index].admin_notes,
      updated_at: new Date().toISOString()
    };
    
    saveBookings(bookings);
    return { booking: bookings[index], message: 'Booking updated successfully' };
  },

  async deleteBooking(id: string) {
    await delay(300);
    const bookings = getBookings();
    const filtered = bookings.filter(b => b.id !== id);
    saveBookings(filtered);
    return { message: 'Booking deleted successfully' };
  },

  async getStats(): Promise<BookingStats> {
    await delay(200);
    const bookings = getBookings();
    const today = new Date().toISOString().split('T')[0];
    
    return {
      total: bookings.length,
      pending: bookings.filter(b => b.status === 'pending').length,
      approved: bookings.filter(b => b.status === 'approved').length,
      rejected: bookings.filter(b => b.status === 'rejected').length,
      completed: bookings.filter(b => b.status === 'completed').length,
      today: bookings.filter(b => b.visit_date === today).length
    };
  }
};
