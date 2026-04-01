export interface Booking {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  visit_date: string;
  visit_time: string;
  purpose: string;
  notes?: string;
  number_of_visitors: number;
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  admin_notes?: string;
  created_at: string;
  updated_at: string;
  paid_services?: PaidService[];
}

export interface PaidService {
  id: string;
  booking_id: string;
  service_type: 'private_car_pickup' | 'escort_service';
  amount: number;
  stripe_payment_intent_id?: string;
  payment_status: 'pending' | 'succeeded' | 'failed' | 'refunded';
  created_at: string;
}

export interface BookingFormData {
  fullName: string;
  email: string;
  phone: string;
  visitDate: string;
  visitTime: string;
  purpose: string;
  notes: string;
  numberOfVisitors: number;
}

export interface User {
  id: string;
  username: string;
  role: 'admin' | 'user';
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
}

export interface BookingStats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  completed: number;
  today: number;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface PaymentData {
  clientSecret: string;
  paymentIntentId: string;
  amount: number;
  lineItems: { name: string; amount: number; serviceType: string }[];
}
