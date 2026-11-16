import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ShieldCheck, User, LogOut, ChevronDown, Check, Briefcase, Eye, Shield, Palette } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const THEMES = [
  { id: 'cobalt', name: 'Sapphire & Cyan', color: '#0284c7', desc: 'Precision oceanic blue' },
  { id: 'emerald', name: 'Emerald Craft', color: '#059669', desc: 'Verified tradecraft green' },
  { id: 'amber', name: 'Amber Forge', color: '#d97706', desc: 'Industrial warm bronze' },
  { id: 'violet', name: 'Royal Violet', color: '#7c3aed', desc: 'Regal artisan violet' },
  { id: 'obsidian', name: 'Midnight Dark', color: '#38bdf8', desc: 'Sleek obsidian dark' },
];

export default function Navbar() {
  const {
    user,
    logout,
    quickDemoLogin,
    returnToMyAccount,
    savedRealUser,
    isDemoAccount,
    hasSavedRealAccount
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showDemoMenu, setShowDemoMenu] = useState(false);
  const [showPaletteMenu, setShowPaletteMenu] = useState(false);
  const [currentTheme, setCurrentTheme] = useState(() => localStorage.getItem('skillledger_theme') || localStorage.getItem('skillproof_theme') || 'cobalt');

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleReturnToMyAccount = () => {
    const realUser = returnToMyAccount();
    if (realUser) {
      setShowDemoMenu(false);
      if (realUser.role === 'worker') navigate('/worker/dashboard');
      else if (realUser.role === 'verifier') navigate('/verifier/dashboard');
      else navigate('/employer/dashboard');
    }
  };

  const handleThemeChange = (themeId) => {
    setCurrentTheme(themeId);
    localStorage.setItem('skillledger_theme', themeId);
    document.documentElement.setAttribute('data-theme', themeId);
    setShowPaletteMenu(false);
  };

  const handleDemoSwitch = async (role) => {
    try {
      const loggedUser = await quickDemoLogin(role);
      setShowDemoMenu(false);
      if (loggedUser.role === 'worker') navigate('/worker/dashboard');
      else if (loggedUser.role === 'verifier') navigate('/verifier/dashboard');
      else if (loggedUser.role === 'employer' || loggedUser.role === 'customer') navigate('/employer/dashboard');
    } catch (err) {
      alert(`Demo login error: ${err.message}`);
    }
  };

  const getDashboardPath = () => {
    if (!user) return '/login';
    if (user.role === 'worker') return '/worker/dashboard';
    if (user.role === 'verifier') return '/verifier/dashboard';
    if (user.role === 'employer' || user.role === 'customer') return '/employer/dashboard';
    return '/';
  };

  const activeThemeObj = THEMES.find((t) => t.id === currentTheme) || THEMES[0];

  return (
    <>
      {hasSavedRealAccount && savedRealUser && (
        <div style={{
          background: 'linear-gradient(90deg, #fef3c7, #fde68a)',
          color: '#92400e',
          padding: '0.5rem 1rem',
          fontSize: '0.82rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '1rem',
          borderBottom: '1px solid #fcd34d',
          fontWeight: 500,
          boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
          flexWrap: 'wrap'
        }}>
          <span>
            👁️ <strong>Demo Preview Active:</strong> You are currently viewing as <strong>{user?.full_name} ({user?.role})</strong>. Your personal account (<strong>{savedRealUser.full_name}</strong>) is safely preserved.
          </span>
          <button
            type="button"
            onClick={handleReturnToMyAccount}
            className="btn btn-sm btn-primary"
            style={{ padding: '0.25rem 0.8rem', fontSize: '0.78rem', fontWeight: 700 }}
          >
            ⭐ Back to My Account ({savedRealUser.full_name})
          </button>
        </div>
      )}

      <header className="navbar">
      <div className="nav-inner">
        {/* Brand Logo */}
        <Link to="/" className="brand-logo" style={{ textDecoration: 'none' }}>
          <div className="brand-icon">
            <ShieldCheck size={20} strokeWidth={2.5} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <span style={{ fontSize: '1.25rem', fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--text-main)' }}>
              SKILL<span style={{ color: 'var(--primary)' }}>LEDGER</span>
            </span>
          </div>
        </Link>

        {/* Navigation Links */}
        <nav className="nav-links">
          <Link to="/" className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}>Home</Link>
          <a href="/#how-it-works" className="nav-link">How It Works</a>
          <Link
            to="/workers"
            className={`nav-link ${location.pathname === '/workers' ? 'active' : ''}`}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600 }}
          >
            <span style={{ color: 'var(--primary)', display: 'inline-flex' }}>📍</span>
            <span>Find Workers</span>
          </Link>
          <a href="/#about" className="nav-link">About</a>
        </nav>

        {/* Right Actions */}
        <div className="nav-actions">
          {/* Palette Switcher */}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ fontSize: '0.78rem', background: 'var(--bg-card)', borderColor: 'var(--border-color)', gap: '0.4rem' }}
              onClick={() => {
                setShowPaletteMenu(!showPaletteMenu);
                setShowDemoMenu(false);
              }}
              title="Change Color Palette"
            >
              <Palette size={14} color="var(--primary)" />
              <span style={{ width: 9, height: 9, borderRadius: '50%', background: activeThemeObj.color, display: 'inline-block' }}></span>
              <span style={{ display: 'none', md: 'inline' }}>Theme</span>
              <ChevronDown size={13} />
            </button>

            {showPaletteMenu && (
              <div
                style={{
                  position: 'absolute',
                  top: '100%',
                  right: 0,
                  marginTop: '0.5rem',
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '12px',
                  boxShadow: 'var(--shadow-lg)',
                  padding: '0.5rem',
                  width: '210px',
                  zIndex: 70,
                }}
              >
                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-light)', textTransform: 'uppercase', padding: '0.35rem 0.5rem' }}>
                  Select Color Palette
                </div>
                {THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleThemeChange(t.id)}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '0.45rem 0.6rem',
                      border: 'none',
                      background: currentTheme === t.id ? 'var(--primary-light)' : 'transparent',
                      borderRadius: '8px',
                      fontSize: '0.82rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      cursor: 'pointer',
                      color: 'var(--text-main)',
                      marginBottom: '2px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                      <span style={{ width: 12, height: 12, borderRadius: '50%', background: t.color, flexShrink: 0 }}></span>
                      <span style={{ fontWeight: currentTheme === t.id ? 700 : 500 }}>{t.name}</span>
                    </div>
                    {currentTheme === t.id && <Check size={14} color="var(--primary)" strokeWidth={3} />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Quick Demo Selector */}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ fontSize: '0.78rem', background: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
              onClick={() => {
                setShowDemoMenu(!showDemoMenu);
                setShowPaletteMenu(false);
              }}
            >
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--verified-green)', display: 'inline-block' }}></span>
              <span>1-Click Demo Login</span>
              <ChevronDown size={14} />
            </button>

            {showDemoMenu && (
              <div
                style={{
                  position: 'absolute',
                  top: '100%',
                  right: 0,
                  marginTop: '0.5rem',
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '12px',
                  boxShadow: 'var(--shadow-lg)',
                  padding: '0.5rem',
                  width: '240px',
                  zIndex: 60,
                }}
              >
                {savedRealUser && (
                  <div style={{ marginBottom: '0.5rem', paddingBottom: '0.5rem', borderBottom: '1px solid var(--border-color)' }}>
                    <button
                      type="button"
                      onClick={handleReturnToMyAccount}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        padding: '0.55rem',
                        background: 'var(--primary)',
                        color: '#ffffff',
                        borderRadius: '8px',
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        cursor: 'pointer',
                        border: 'none',
                      }}
                    >
                      <Check size={16} />
                      <div>
                        <div>Return to My Account</div>
                        <div style={{ fontSize: '0.7rem', opacity: 0.9 }}>{savedRealUser.full_name}</div>
                      </div>
                    </button>
                  </div>
                )}
                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-light)', textTransform: 'uppercase', padding: '0.3rem 0.5rem' }}>
                  Select Presentation Role
                </div>
                <button
                  type="button"
                  onClick={() => handleDemoSwitch('worker')}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '0.5rem',
                    border: 'none',
                    background: user?.role === 'worker' ? 'var(--primary-light)' : 'transparent',
                    borderRadius: '8px',
                    fontSize: '0.85rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    cursor: 'pointer',
                    color: 'var(--text-main)',
                  }}
                >
                  <Briefcase size={16} color="var(--primary)" />
                  <div>
                    <div style={{ fontWeight: 600 }}>Worker Demo</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Marcus Vance (Electrician)</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleDemoSwitch('verifier')}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '0.5rem',
                    border: 'none',
                    background: user?.role === 'verifier' ? 'var(--primary-light)' : 'transparent',
                    borderRadius: '8px',
                    fontSize: '0.85rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    cursor: 'pointer',
                    color: 'var(--text-main)',
                  }}
                >
                  <Shield size={16} color="var(--verified-green)" />
                  <div>
                    <div style={{ fontWeight: 600 }}>Verifier Demo</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Dr. Arthur Campbell</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleDemoSwitch('employer')}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '0.5rem',
                    border: 'none',
                    background: (user?.role === 'employer' || user?.role === 'customer') ? 'var(--primary-light)' : 'transparent',
                    borderRadius: '8px',
                    fontSize: '0.85rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    cursor: 'pointer',
                    color: 'var(--text-main)',
                  }}
                >
                  <Eye size={16} color="var(--primary)" />
                  <div>
                    <div style={{ fontWeight: 600 }}>Customer Demo</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Apex Talent & Customer</div>
                  </div>
                </button>
              </div>
            )}
          </div>

          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <Link to={getDashboardPath()} className="btn btn-outline btn-sm">
                <User size={15} />
                <span>{user.full_name.split(' ')[0]} ({user.role === 'employer' ? 'customer' : user.role})</span>
              </Link>
              <button onClick={handleLogout} className="btn btn-outline btn-sm" title="Log Out">
                <LogOut size={15} />
              </button>
            </div>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline btn-sm">Log In</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Get Started</Link>
            </>
          )}
        </div>
      </div>
    </header>
    </>
  );
}
