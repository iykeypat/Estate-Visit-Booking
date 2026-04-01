import { useState, useEffect, useCallback } from 'react';
import type { User, LoginCredentials } from '@/types';
import { apiRequest } from './useApi';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

interface LoginResponse {
  token: string;
  user: User;
}

export function useAuth() {
  const [state, setState] = useState<AuthState>({
    user: null,
    token: localStorage.getItem('token'),
    isAuthenticated: false,
    isLoading: true
  });

  // Verify token on mount
  useEffect(() => {
    const verifyToken = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        setState(prev => ({ ...prev, isLoading: false }));
        return;
      }

      const { data, error } = await apiRequest<{ user: User }>('/auth/verify', {
        token
      });

      if (error || !data) {
        localStorage.removeItem('token');
        setState({
          user: null,
          token: null,
          isAuthenticated: false,
          isLoading: false
        });
      } else {
        setState({
          user: data.user,
          token,
          isAuthenticated: true,
          isLoading: false
        });
      }
    };

    verifyToken();
  }, []);

  const login = useCallback(async (credentials: LoginCredentials) => {
    const { data, error } = await apiRequest<LoginResponse>('/auth/login', {
      method: 'POST',
      body: credentials
    });

    if (error || !data) {
      return { success: false, error: error || 'Login failed' };
    }

    localStorage.setItem('token', data.token);
    setState({
      user: data.user,
      token: data.token,
      isAuthenticated: true,
      isLoading: false
    });

    return { success: true, error: null };
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setState({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false
    });
  }, []);

  return {
    ...state,
    login,
    logout
  };
}
