import { useState, useEffect } from 'react';
import { Toaster, toast } from 'sonner';
import { loadStripe } from '@stripe/stripe-js';
import { Elements } from '@stripe/react-stripe-js';
import { Hero } from '@/components/Hero';
import { BookingForm } from '@/components/BookingForm';
import { LoginForm } from '@/components/LoginForm';
import { AdminDashboard } from '@/components/AdminDashboard';
import { PaymentForm } from '@/components/PaymentForm';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useAuth } from '@/hooks/useAuth';
import { useBookings } from '@/hooks/useBookings';
import type { BookingFormData, LoginCredentials, PaymentData } from '@/types';
import './App.css';

type ViewState = 'home' | 'admin-login' | 'admin-dashboard';

// Initialize Stripe
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY || '');

function App() {
  const [view, setView] = useState<ViewState>('home');
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [paymentData, setPaymentData] = useState<PaymentData | null>(null);
  
  const { token, isAuthenticated, isLoading, login, logout } = useAuth();
  const {
    bookings,
    stats,
    loading: bookingsLoading,
    fetchBookings,
    fetchStats,
    createBooking,
    updateBookingStatus,
    deleteBooking
  } = useBookings(token);

  // Redirect to dashboard if already authenticated
  useEffect(() => {
    if (isAuthenticated && view === 'admin-login') {
      setView('admin-dashboard');
    }
  }, [isAuthenticated, view]);

  // Fetch data when entering dashboard
  useEffect(() => {
    if (view === 'admin-dashboard' && token) {
      fetchBookings();
      fetchStats();
    }
  }, [view, token]);

  const handleBookingSubmit = async (formData: BookingFormData & { services: string[] }) => {
    const { data, error } = await createBooking(formData);
    
    if (error) {
      toast.error(error);
      return { error };
    }
    
    if (data?.payment) {
      // Show payment dialog
      setPaymentData(data.payment);
      setPaymentDialogOpen(true);
    } else {
      toast.success('Booking submitted successfully!');
    }
    
    return { data };
  };

  const handlePaymentSuccess = () => {
    setPaymentDialogOpen(false);
    setPaymentData(null);
    toast.success('Payment successful! Your booking is confirmed.');
  };

  const handlePaymentCancel = () => {
    setPaymentDialogOpen(false);
    toast.info('Booking created. You can pay for services later.');
  };

  const handleLogin = async (credentials: LoginCredentials) => {
    const { success, error } = await login(credentials);
    
    if (success) {
      toast.success('Welcome back, Admin!');
      setView('admin-dashboard');
    } else {
      toast.error(error || 'Login failed');
    }
    
    return { success, error };
  };

  const handleLogout = () => {
    logout();
    setView('home');
    toast.success('Logged out successfully');
  };

  const handleUpdateStatus = async (id: string, status: string) => {
    const { error } = await updateBookingStatus(id, status);
    
    if (error) {
      toast.error(error);
    } else {
      toast.success(`Booking ${status} successfully`);
      fetchStats();
    }
  };

  const handleDelete = async (id: string) => {
    const { error } = await deleteBooking(id);
    
    if (error) {
      toast.error(error);
    } else {
      toast.success('Booking deleted successfully');
      fetchStats();
    }
  };

  const handleRefresh = (filters?: { status?: string; search?: string }) => {
    fetchBookings(filters);
  };

  // Render based on current view
  if (view === 'admin-login') {
    return (
      <>
        <LoginForm onSubmit={handleLogin} />
        <Toaster position="top-center" />
      </>
    );
  }

  if (view === 'admin-dashboard') {
    if (isLoading) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full" />
        </div>
      );
    }

    if (!isAuthenticated) {
      setView('admin-login');
      return null;
    }

    return (
      <>
        <AdminDashboard
          bookings={bookings}
          stats={stats}
          loading={bookingsLoading}
          onLogout={handleLogout}
          onUpdateStatus={handleUpdateStatus}
          onDelete={handleDelete}
          onRefresh={handleRefresh}
        />
        <Toaster position="top-center" />
      </>
    );
  }

  // Home view
  return (
    <div className="min-h-screen bg-gray-50">
      <Hero onAdminClick={() => setView('admin-login')} />
      
      {/* Booking Section */}
      <section id="booking" className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              Book Your Visit
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Schedule your visit to our estate. Add optional services for a premium experience.
            </p>
          </div>
          
          <BookingForm 
            onSubmit={handleBookingSubmit} 
            onPaymentRequired={(payment) => {
              setPaymentData(payment);
              setPaymentDialogOpen(true);
            }}
          />
        </div>
      </section>

      {/* Payment Dialog */}
      <Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Complete Payment</DialogTitle>
          </DialogHeader>
          {paymentData && (
            <Elements 
              stripe={stripePromise} 
              options={{ 
                clientSecret: paymentData.clientSecret,
                appearance: { theme: 'stripe' }
              }}
            >
              <PaymentForm
                amount={paymentData.amount}
                onSuccess={handlePaymentSuccess}
                onCancel={handlePaymentCancel}
              />
            </Elements>
          )}
        </DialogContent>
      </Dialog>

      {/* Info Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center p-6">
              <div className="w-14 h-14 bg-emerald-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                <svg className="w-7 h-7 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold mb-2">Easy Booking</h3>
              <p className="text-gray-600">
                Simple and intuitive booking process. Schedule your visit in just a few clicks.
              </p>
            </div>
            <div className="text-center p-6">
              <div className="w-14 h-14 bg-emerald-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                <svg className="w-7 h-7 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold mb-2">Flexible Timing</h3>
              <p className="text-gray-600">
                Choose from multiple time slots that fit your schedule. Available 7 days a week.
              </p>
            </div>
            <div className="text-center p-6">
              <div className="w-14 h-14 bg-emerald-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                <svg className="w-7 h-7 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold mb-2">Premium Services</h3>
              <p className="text-gray-600">
                Enhance your visit with private car pickup and personal escort services.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-3 gap-8">
            <div>
              <h3 className="text-xl font-bold mb-4">EstateVis</h3>
              <p className="text-gray-400">
                Modern visitation booking system for estates and properties.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Quick Links</h4>
              <ul className="space-y-2 text-gray-400">
                <li>
                  <a href="#booking" className="hover:text-white transition-colors">
                    Book a Visit
                  </a>
                </li>
                <li>
                  <button 
                    onClick={() => setView('admin-login')}
                    className="hover:text-white transition-colors"
                  >
                    Admin Portal
                  </button>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Premium Services</h4>
              <ul className="space-y-2 text-gray-400">
                <li>Private Car Pickup - $5.00</li>
                <li>Escort Service - $3.00</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>&copy; {new Date().getFullYear()} EstateVis. All rights reserved.</p>
          </div>
        </div>
      </footer>

      <Toaster position="top-center" richColors />
    </div>
  );
}

export default App;
