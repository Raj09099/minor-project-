import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('skillledger_user') || localStorage.getItem('skillproof_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('skillledger_token') || localStorage.getItem('skillproof_token'));
  const [savedRealUser, setSavedRealUser] = useState(() => {
    const saved = localStorage.getItem('skillledger_real_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(true);

  // Check if current session is a demo account
  const isDemoAccount = !!(user && (user.email.endsWith('@skillproof.demo') || user.email.includes('.demo')));
  const hasSavedRealAccount = !!(savedRealUser && isDemoAccount);

  useEffect(() => {
    const verifyUser = async () => {
      if (token) {
        try {
          const me = await api.getMe();
          setUser(me);
          localStorage.setItem('skillledger_user', JSON.stringify(me));
          // If this is a real user, preserve as real user session
          if (me && !me.email.endsWith('@skillproof.demo') && !me.email.includes('.demo')) {
            localStorage.setItem('skillledger_real_user', JSON.stringify(me));
            localStorage.setItem('skillledger_real_token', token);
            setSavedRealUser(me);
          }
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
    localStorage.setItem('skillproof_token', res.access_token);
    localStorage.setItem('skillproof_user', JSON.stringify(res.user));
    setToken(res.access_token);
    setUser(res.user);

    // If real user (not demo), remember as primary personal session
    if (!res.user.email.endsWith('@skillproof.demo') && !res.user.email.includes('.demo')) {
      localStorage.setItem('skillledger_real_user', JSON.stringify(res.user));
      localStorage.setItem('skillledger_real_token', res.access_token);
      setSavedRealUser(res.user);
    }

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
    setSavedRealUser(null);
    setToken(null);
    setUser(null);
  };

  const quickDemoLogin = async (role) => {
    // If currently logged into a real account, safeguard it before previewing demo
    if (user && !user.email.endsWith('@skillproof.demo') && !user.email.includes('.demo') && token) {
      localStorage.setItem('skillledger_real_user', JSON.stringify(user));
      localStorage.setItem('skillledger_real_token', token);
      setSavedRealUser(user);
    }

    let email = '';
    const password = 'password123';
    if (role === 'worker') email = 'worker@skillproof.demo';
    else if (role === 'verifier') email = 'verifier@skillproof.demo';
    else if (role === 'employer') email = 'employer@skillproof.demo';
    else throw new Error('Unknown role');

    const res = await api.login({ email, password });
    localStorage.setItem('skillledger_token', res.access_token);
    localStorage.setItem('skillledger_user', JSON.stringify(res.user));
    setToken(res.access_token);
    setUser(res.user);
    return res.user;
  };

  const returnToMyAccount = () => {
    const realToken = localStorage.getItem('skillledger_real_token');
    const realUserStr = localStorage.getItem('skillledger_real_user');
    if (realToken && realUserStr) {
      const realUser = JSON.parse(realUserStr);
      localStorage.setItem('skillledger_token', realToken);
      localStorage.setItem('skillledger_user', realUserStr);
      localStorage.setItem('skillproof_token', realToken);
      localStorage.setItem('skillproof_user', realUserStr);
      setToken(realToken);
      setUser(realUser);
      return realUser;
    }
    return null;
  };

  return (
    <AuthContext.Provider value={{
      user,
      token,
      loading,
      login,
      register,
      logout,
      quickDemoLogin,
      returnToMyAccount,
      savedRealUser,
      isDemoAccount,
      hasSavedRealAccount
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
