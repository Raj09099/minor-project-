import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';

export default function DashboardLayout({ allowedRole }) {
  const { user, loading } = useAuth();

  let storedUser = user;
  if (!storedUser) {
    try {
      const savedUserJson = localStorage.getItem('skillledger_user') || localStorage.getItem('skillproof_user');
      storedUser = savedUserJson ? JSON.parse(savedUserJson) : null;
    } catch {
      storedUser = null;
    }
  }
  const currentUser = user || storedUser;

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#f8fafc' }}>
        <div style={{ color: '#64748b', fontSize: '0.9rem' }}>Loading workspace...</div>
      </div>
    );
  }

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  const userMatchesAllowedRole = 
    currentUser.role === allowedRole || 
    (allowedRole === 'employer' && (currentUser.role === 'employer' || currentUser.role === 'customer'));

  if (allowedRole && !userMatchesAllowedRole) {
    // Redirect to correct dashboard
    if (currentUser.role === 'worker') return <Navigate to="/worker/dashboard" replace />;
    if (currentUser.role === 'verifier') return <Navigate to="/verifier/dashboard" replace />;
    if (currentUser.role === 'employer' || currentUser.role === 'customer') return <Navigate to="/employer/dashboard" replace />;
    return <Navigate to="/" replace />;
  }


  return (
    <div className="app-container">
      <Navbar />
      <div className="dashboard-layout">
        <Sidebar role={currentUser.role} />
        <main className="dashboard-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
