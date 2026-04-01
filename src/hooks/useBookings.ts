import { useState, useCallback } from 'react';
import type { Booking, BookingFormData, BookingStats, PaymentData } from '@/types';
import { apiRequest } from './useApi';

export function useBookings(token: string | null) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [stats, setStats] = useState<BookingStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchBookings = useCallback(async (filters?: { status?: string; search?: string }) => {
    if (!token) return;

    setLoading(true);
    setError(null);

    const queryParams = new URLSearchParams();
    if (filters?.status && filters.status !== 'all') {
      queryParams.append('status', filters.status);
    }
    if (filters?.search) {
      queryParams.append('search', filters.search);
    }

    const query = queryParams.toString() ? `?${queryParams.toString()}` : '';
    const { data, error } = await apiRequest<Booking[]>(`/bookings${query}`, { token });

    if (error) {
      setError(error);
    } else if (data) {
      setBookings(data);
    }

    setLoading(false);
  }, [token]);

  const fetchStats = useCallback(async () => {
    if (!token) return;

    const { data, error } = await apiRequest<BookingStats>('/stats', { token });

    if (!error && data) {
      setStats(data);
    }
  }, [token]);

  const createBooking = useCallback(async (formData: BookingFormData & { services: string[] }) => {
    const { data, error } = await apiRequest<{ booking: Booking; payment?: PaymentData; message: string }>('/bookings', {
      method: 'POST',
      body: formData
    });

    return { data, error };
  }, []);

  const updateBookingStatus = useCallback(async (id: string, status: string, adminNotes?: string) => {
    if (!token) return { error: 'Not authenticated' };

    const { data, error } = await apiRequest<{ booking: Booking; message: string }>(`/bookings/${id}`, {
      method: 'PATCH',
      body: { status, admin_notes: adminNotes },
      token
    });

    if (!error && data) {
      setBookings(prev =>
        prev.map(b => (b.id === id ? data.booking : b))
      );
    }

    return { data, error };
  }, [token]);

  const deleteBooking = useCallback(async (id: string) => {
    if (!token) return { error: 'Not authenticated' };

    const { data, error } = await apiRequest<{ message: string }>(`/bookings/${id}`, {
      method: 'DELETE',
      token
    });

    if (!error) {
      setBookings(prev => prev.filter(b => b.id !== id));
    }

    return { data, error };
  }, [token]);

  return {
    bookings,
    stats,
    loading,
    error,
    fetchBookings,
    fetchStats,
    createBooking,
    updateBookingStatus,
    deleteBooking
  };
}
