import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

const parseStoredUser = () => {
  try {
    const saved = localStorage.getItem('skillledger_user') || localStorage.getItem('skillproof_user');
    return saved ? JSON.parse(saved) : null;
  } catch {
    localStorage.removeItem('skillledger_user');
    localStorage.removeItem('skillproof_user');
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(parseStoredUser);
  const [token, setToken] = useState(() => localStorage.getItem('skillledger_token') || localStorage.getItem('skillproof_token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const verifyUser = async () => {
      if (token) {
        try {
          const me = await api.getMe();
          setUser(me);
          localStorage.setItem('skillledger_user', JSON.stringify(me));
        } catch (err) {
          console.warn('Session expired or invalid token:', err.message);
          logout();
        }
      }
      setLoading(false);
    };
    verifyUser();
  }, [token]);

  const login = async (email, password) => {
    const res = await api.login({ email, password });
    localStorage.setItem('skillledger_token', res.access_token);
    localStorage.setItem('skillledger_user', JSON.stringify(res.user));
    setToken(res.access_token);
    setUser(res.user);
    return res.user;
  };

  const register = async (userData) => {
    const res = await api.register(userData);
    return res;
  };

  const logout = () => {
    localStorage.removeItem('skillledger_token');
    localStorage.removeItem('skillledger_user');
    localStorage.removeItem('skillproof_token');
    localStorage.removeItem('skillproof_user');
    localStorage.removeItem('skillledger_real_user');
    localStorage.removeItem('skillledger_real_token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{
      user,
      token,
      loading,
      login,
      register,
      logout,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
