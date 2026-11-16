import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="footer" style={{ borderTop: '1px solid var(--border-color)', background: 'var(--bg-card)', padding: '2.5rem 1.5rem 1.5rem' }}>
      <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1.5rem', paddingBottom: '2rem', borderBottom: '1px solid var(--border-color)' }}>
          {/* Brand */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div className="brand-icon" style={{ width: '32px', height: '32px' }}>
              <ShieldCheck size={18} strokeWidth={2.5} />
            </div>
            <div>
              <span style={{ fontSize: '1.2rem', fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--text-main)' }}>
                SKILL<span style={{ color: 'var(--primary)' }}>LEDGER</span>
              </span>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: '2px 0 0 0' }}>
                Verified skilled trades & digital evidence platform
              </p>
            </div>
          </div>

          {/* Quick Links */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap', fontSize: '0.88rem', fontWeight: 600 }}>
            <Link to="/workers" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>
              Find Workers
            </Link>
            <a href="/#how-it-works" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>
              How It Works
            </a>
            <Link to="/login" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>
              Sign In
            </Link>
            <Link to="/register" style={{ color: 'var(--primary)', textDecoration: 'none', fontWeight: 700 }}>
              Join Platform
            </Link>
          </div>
        </div>

        {/* Bottom copyright */}
        <div style={{ paddingTop: '1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', fontSize: '0.8rem', color: 'var(--text-light)' }}>
          <div>
            © {new Date().getFullYear()} SKILLLEDGER. Transparent worker discovery & verification.
          </div>
          <div>
            Fast, secure, verified local trades.
          </div>
        </div>
      </div>
    </footer>
  );
}
