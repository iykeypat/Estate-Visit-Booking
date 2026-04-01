const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.warn('Warning: SUPABASE_URL or SUPABASE_SERVICE_KEY not set. Using fallback configuration.');
}

const supabase = createClient(
  supabaseUrl || 'https://your-project.supabase.co',
  supabaseKey || 'your-service-key'
);

// Booking operations
const bookingsDB = {
  async getAll() {
    const { data, error } = await supabase
      .from('bookings')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  },

  async getById(id) {
    const { data, error } = await supabase
      .from('bookings')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) return null;
    return data;
  },

  async create(bookingData) {
    const { data, error } = await supabase
      .from('bookings')
      .insert([{
        full_name: bookingData.fullName,
        email: bookingData.email,
        phone: bookingData.phone,
        visit_date: bookingData.visitDate,
        visit_time: bookingData.visitTime,
        purpose: bookingData.purpose,
        notes: bookingData.notes || '',
        number_of_visitors: bookingData.numberOfVisitors || 1,
        status: 'pending'
      }])
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async update(id, updates) {
    const updateData = {};
    if (updates.status) updateData.status = updates.status;
    if (updates.admin_notes !== undefined) updateData.admin_notes = updates.admin_notes;

    const { data, error } = await supabase
      .from('bookings')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();
    
    if (error) return null;
    return data;
  },

  async delete(id) {
    const { error } = await supabase
      .from('bookings')
      .delete()
      .eq('id', id);
    
    return !error;
  },

  async getByStatus(status) {
    const { data, error } = await supabase
      .from('bookings')
      .select('*')
      .eq('status', status)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  },

  async getByDate(date) {
    const { data, error } = await supabase
      .from('bookings')
      .select('*')
      .eq('visit_date', date)
      .order('visit_time', { ascending: true });
    
    if (error) throw error;
    return data || [];
  },

  async getStats() {
    const { data: totalData } = await supabase.from('bookings').select('id', { count: 'exact' });
    const { data: pendingData } = await supabase.from('bookings').select('id').eq('status', 'pending');
    const { data: approvedData } = await supabase.from('bookings').select('id').eq('status', 'approved');
    const { data: rejectedData } = await supabase.from('bookings').select('id').eq('status', 'rejected');
    const { data: completedData } = await supabase.from('bookings').select('id').eq('status', 'completed');
    
    const today = new Date().toISOString().split('T')[0];
    const { data: todayData } = await supabase.from('bookings').select('id').eq('visit_date', today);

    return {
      total: totalData?.length || 0,
      pending: pendingData?.length || 0,
      approved: approvedData?.length || 0,
      rejected: rejectedData?.length || 0,
      completed: completedData?.length || 0,
      today: todayData?.length || 0
    };
  }
};

// User operations
const usersDB = {
  async getByUsername(username) {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('username', username)
      .single();
    
    if (error) return null;
    return data;
  },

  async create(userData) {
    const { data, error } = await supabase
      .from('users')
      .insert([{
        username: userData.username,
        password: userData.password,
        role: userData.role || 'user'
      }])
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }
};

// Paid services operations
const paidServicesDB = {
  async create(serviceData) {
    const { data, error } = await supabase
      .from('paid_services')
      .insert([{
        booking_id: serviceData.bookingId,
        service_type: serviceData.serviceType,
        amount: serviceData.amount,
        stripe_payment_intent_id: serviceData.paymentIntentId,
        payment_status: serviceData.paymentStatus || 'pending'
      }])
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async getByBookingId(bookingId) {
    const { data, error } = await supabase
      .from('paid_services')
      .select('*')
      .eq('booking_id', bookingId);
    
    if (error) throw error;
    return data || [];
  },

  async updatePaymentStatus(paymentIntentId, status) {
    const { data, error } = await supabase
      .from('paid_services')
      .update({ payment_status: status })
      .eq('stripe_payment_intent_id', paymentIntentId)
      .select()
      .single();
    
    if (error) return null;
    return data;
  }
};

module.exports = { supabase, bookingsDB, usersDB, paidServicesDB };
