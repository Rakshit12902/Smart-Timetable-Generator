import React, { createContext, useContext, useEffect, useState, type ReactNode, useCallback, useMemo } from 'react';
import { fetchApi } from '../api';

interface User {
  id: string;
  email: string;
  role: string;
  first_name: string;
  last_name: string;
  institution_id: string;
  context_id?: string;
  context_name?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (token: string, user: User) => void;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

import { useAuthStore } from '../store/authStore';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    // Load token and user from local storage on init
    const storedToken = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');
    
    if (storedToken && storedUser) {
      setToken(storedToken);
      setUser(JSON.parse(storedUser));
    }
  }, []);

  useEffect(() => {
    if (user) {
      let formattedRole = user.role.charAt(0).toUpperCase() + user.role.slice(1).toLowerCase();
      if (user.role === 'SUPER_ADMIN') {
        formattedRole = 'SuperAdmin';
      } else if (user.role === 'DEPT_ADMIN' || user.role === 'ADMIN') {
        formattedRole = 'Admin';
      }
      
      useAuthStore.getState().setAuth(
        formattedRole as any, 
        user.context_id || user.institution_id || user.id, 
        user.context_name || `${user.first_name} ${user.last_name}`,
        user
      );
    } else {
      useAuthStore.getState().logout();
    }
  }, [user]);

  const login = useCallback((newToken: string, newUser: User) => {
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(newUser));
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }, []);

  const value = useMemo(() => ({
    user,
    token,
    login,
    logout,
    isAuthenticated: !!token
  }), [user, token, login, logout]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
