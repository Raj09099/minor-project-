import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, User, Award, FileCheck2, Clock,
  Briefcase, Settings, LogOut, CheckSquare, Search, Bookmark, Users
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Sidebar({ role }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <aside className="sidebar">
      {/* Role Indicator Banner */}
      <div style={{ marginBottom: '1.25rem', padding: '0.75rem', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
        <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', fontWeight: 600, color: '#64748b' }}>
          Active Portal
        </div>
        <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a', textTransform: 'capitalize' }}>
          {role === 'employer' ? 'Customer' : role} Workspace
        </div>
        <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '2px' }}>
          {user?.full_name}
        </div>
      </div>

      {/* Worker Links */}
      {role === 'worker' && (
        <>
          <div className="sidebar-heading">Navigation</div>
          <nav className="sidebar-nav">
            <NavLink to="/worker/dashboard" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
              <LayoutDashboard size={18} />
              <span>Dashboard</span>
            </NavLink>
            <NavLink to="/worker/profile" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
              <User size={18} />
              <span>My Profile</span>
            </NavLink>
            <NavLink to="/worker/skills" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
              <Award size={18} />
              <span>My Skills</span>
            </NavLink>
            <NavLink to="/worker/evidence" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
              <FileCheck2 size={18} />
              <span>My Evidence</span>
            </NavLink>
            <NavLink to="/worker/experience" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
              <Briefcase size={18} />
              <span>My Experience</span>
            </NavLink>
          </nav>
        </>
      )}

      {/* Verifier Links */}
      {role === 'verifier' && (
        <>
          <div className="sidebar-heading">Verification Queue</div>
          <nav className="sidebar-nav">
            <NavLink to="/verifier/dashboard" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
              <LayoutDashboard size={18} />
              <span>Dashboard</span>
            </NavLink>
            <NavLink to="/verifier/reviews" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
              <CheckSquare size={18} />
              <span>Evidence Reviews</span>
            </NavLink>
            <NavLink to="/verifier/workers" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
              <Users size={18} />
              <span>Worker Profiles</span>
            </NavLink>
          </nav>
        </>
      )}

      {/* Customer Links */}
      {(role === 'employer' || role === 'customer') && (
        <>
          <div className="sidebar-heading">Customer Portal</div>
          <nav className="sidebar-nav">
            <NavLink to="/employer/dashboard" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
              <LayoutDashboard size={18} />
              <span>My Works & Dashboard</span>
            </NavLink>
            <NavLink to="/workers" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
              <Search size={18} />
              <span>Find & Hire Workers</span>
            </NavLink>
            <NavLink to="/employer/saved" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
              <Bookmark size={18} />
              <span>Saved Profiles</span>
            </NavLink>
          </nav>
        </>
      )}

      {/* Bottom Session Logout */}
      <div style={{ marginTop: 'auto', paddingTop: '1.5rem', borderTop: '1px solid #e2e8f0' }}>
        <button
          type="button"
          onClick={handleLogout}
          className="sidebar-link"
          style={{ width: '100%', border: 'none', background: 'transparent', textAlign: 'left', color: '#dc2626' }}
        >
          <LogOut size={18} />
          <span>Log Out</span>
        </button>
      </div>
    </aside>
  );
}
