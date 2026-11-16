import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck, Search, Users, ArrowRight,
  CheckCircle2, Sparkles, Navigation, MapPin,
  Clock, Phone, Briefcase, Award, Check
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { useAuth } from '../context/AuthContext';

const HERO_TRADES = [
  { id: 'electrician', label: 'Electrician', icon: '⚡' },
  { id: 'plumber', label: 'Plumber', icon: '🔧' },
  { id: 'carpenter', label: 'Carpenter', icon: '🪚' },
  { id: 'hvac', label: 'AC & HVAC', icon: '❄️' },
  { id: 'mechanic', label: 'Auto Mechanic', icon: '🚗' },
  { id: 'welder', label: 'Welder', icon: '🔩' },
];

const FEATURED_TRADES = [
  { id: 'plumber', label: 'Plumbing Services', icon: '🔧', tag: 'Emergency & Repairs', desc: 'Pipe leak repairs, water heater installation, brazing, and fixture fitting.' },
  { id: 'electrician', label: 'Electrical Work', icon: '⚡', tag: 'Panels & Wiring', desc: 'Breaker panel upgrades, EV chargers, wiring diagnostics, and lighting.' },
  { id: 'carpenter', label: 'Carpentry & Wood', icon: '🪚', tag: 'Custom & Framing', desc: 'Cabinetry, structural framing, exterior decks, doors, and trim joinery.' },
  { id: 'hvac', label: 'AC & HVAC Systems', icon: '❄️', tag: 'Cooling & Heating', desc: 'Air conditioner repairs, mini-splits, refrigerant checks, and thermostats.' },
  { id: 'mechanic', label: 'Auto Diagnostics', icon: '🚗', tag: 'Engine & Brakes', desc: 'Engine troubleshooting, brake servicing, fluid flushes, and electrical diagnostics.' },
  { id: 'welder', label: 'Welding & Steel', icon: '🔩', tag: 'TIG / MIG / Arc', desc: 'Structural steel fabrication, precision aluminum welding, and gate repairs.' },
];

export default function LandingPage() {
  const { quickDemoLogin } = useAuth();
  const navigate = useNavigate();

  const [selectedTrade, setSelectedTrade] = useState('plumber');
  const [locationInput, setLocationInput] = useState('');
  const [detectingLoc, setDetectingLoc] = useState(false);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (selectedTrade && selectedTrade !== 'all') params.set('trade', selectedTrade);
    if (locationInput.trim()) params.set('location', locationInput.trim());
    navigate(`/workers?${params.toString()}`);
  };

  const handleLocateMe = () => {
    setDetectingLoc(true);
    if (!navigator.geolocation) {
      setLocationInput('Austin, TX');
      setDetectingLoc(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      () => {
        setLocationInput('Austin, TX');
        setDetectingLoc(false);
      },
      () => {
        setLocationInput('Austin, TX');
        setDetectingLoc(false);
      },
      { timeout: 4000 }
    );
  };

  const handleDemo = async (role) => {
    try {
      const loggedUser = await quickDemoLogin(role);
      if (loggedUser.role === 'worker') navigate('/worker/dashboard');
      else if (loggedUser.role === 'verifier') navigate('/verifier/dashboard');
      else if (loggedUser.role === 'employer' || loggedUser.role === 'customer') navigate('/employer/dashboard');
    } catch (err) {
      alert(`Login error: ${err.message}`);
    }
  };

  return (
    <div className="app-container">
      <Navbar />

      {/* Hero Section */}
      <section style={{
        background: 'radial-gradient(120% 100% at 50% 0%, var(--primary-light) 0%, var(--bg-primary) 60%, var(--bg-card) 100%)',
        borderBottom: '1px solid var(--border-color)',
        padding: '3.5rem 1.5rem 3rem',
        textAlign: 'center'
      }}>
        <div style={{ maxWidth: '960px', margin: '0 auto' }}>
          
          {/* Brand Badge */}
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            background: 'var(--primary-light)',
            border: '1px solid var(--primary-border)',
            padding: '0.3rem 0.85rem',
            borderRadius: '9999px',
            fontSize: '0.82rem',
            fontWeight: 700,
            color: 'var(--primary)',
            marginBottom: '1.25rem'
          }}>
            <Sparkles size={15} />
            <span>SKILLLEDGER • Verified Skilled Trades Platform</span>
          </div>

          {/* Clean Main Heading */}
          <h1 style={{
            fontSize: 'clamp(2.1rem, 5vw, 3.4rem)',
            fontWeight: 800,
            color: 'var(--text-main)',
            lineHeight: 1.15,
            letterSpacing: '-0.025em',
            marginBottom: '1rem'
          }}>
            Find Nearest Verified <span style={{ background: 'var(--primary-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Skilled Workers</span>
          </h1>

          {/* Punchy 1-sentence description */}
          <p style={{
            fontSize: '1.1rem',
            color: 'var(--text-muted)',
            maxWidth: '650px',
            margin: '0 auto 2rem',
            lineHeight: 1.55
          }}>
            Connect instantly with licensed plumbers, electricians, carpenters, and technicians with verified credentials and live proximity.
          </p>

          {/* Streamlined Search Widget */}
          <div style={{
            background: 'var(--bg-card)',
            border: '1.5px solid var(--primary-border)',
            borderRadius: '16px',
            boxShadow: 'var(--shadow-md)',
            padding: '1.25rem',
            maxWidth: '780px',
            margin: '0 auto 2rem',
            textAlign: 'left'
          }}>
            {/* Quick Trade Pills */}
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
              {HERO_TRADES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTrade(t.id)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.4rem 0.85rem',
                    borderRadius: '9999px',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    border: `1.5px solid ${selectedTrade === t.id ? 'var(--primary)' : 'var(--border-color)'}`,
                    background: selectedTrade === t.id ? 'var(--primary-gradient)' : 'var(--bg-card)',
                    color: selectedTrade === t.id ? '#ffffff' : 'var(--text-main)',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <span>{t.icon}</span>
                  <span>{t.label}</span>
                </button>
              ))}
            </div>

            {/* Input Row */}
            <form onSubmit={handleHeroSearch} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '0.65rem', alignItems: 'center' }}>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  className="form-control"
                  style={{ paddingLeft: '2.4rem', paddingRight: '6.5rem', height: '48px', fontSize: '0.92rem', borderRadius: '10px' }}
                  placeholder="Enter city or area (e.g. Austin, TX)..."
                  value={locationInput}
                  onChange={(e) => setLocationInput(e.target.value)}
                />
                <MapPin size={17} color="var(--primary)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                
                <button
                  type="button"
                  onClick={handleLocateMe}
                  style={{
                    position: 'absolute',
                    right: '0.45rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'var(--primary-light)',
                    border: '1px solid var(--primary-border)',
                    borderRadius: '6px',
                    padding: '0.3rem 0.55rem',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    color: 'var(--primary)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.3rem'
                  }}
                >
                  <Navigation size={11} />
                  <span>{detectingLoc ? 'Locating...' : 'Near Me'}</span>
                </button>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ height: '48px', padding: '0 1.5rem', fontSize: '0.95rem', borderRadius: '10px', whiteSpace: 'nowrap' }}
              >
                <Search size={16} />
                <span>Search {selectedTrade.charAt(0).toUpperCase() + selectedTrade.slice(1)}s</span>
              </button>
            </form>
          </div>

          {/* Pre-Seeded Evaluation Bar (Clean & Compact) */}
          <div style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            borderRadius: '12px',
            padding: '0.85rem 1.25rem',
            maxWidth: '780px',
            margin: '0 auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
            textAlign: 'left'
          }}>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              <strong style={{ color: 'var(--text-main)' }}>Demo Portals:</strong> Click to instantly log in
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button type="button" onClick={() => handleDemo('worker')} className="btn btn-outline btn-sm" style={{ fontSize: '0.78rem', padding: '0.3rem 0.65rem' }}>
                ⚡ Worker Portal
              </button>
              <button type="button" onClick={() => handleDemo('verifier')} className="btn btn-outline btn-sm" style={{ fontSize: '0.78rem', padding: '0.3rem 0.65rem' }}>
                🛡️ Verifier Portal
              </button>
              <button type="button" onClick={() => handleDemo('employer')} className="btn btn-outline btn-sm" style={{ fontSize: '0.78rem', padding: '0.3rem 0.65rem' }}>
                💼 Customer Portal
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Core Value Cards (Clean & Simple) */}
      <section style={{ padding: '3.5rem 1.5rem', background: 'var(--bg-card)', borderBottom: '1px solid var(--border-color)' }}>
        <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
            
            <div className="card" style={{ padding: '1.5rem', borderTop: '3px solid var(--primary)' }}>
              <div style={{ width: '38px', height: '38px', borderRadius: '8px', background: 'var(--primary-light)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.85rem' }}>
                <ShieldCheck size={20} />
              </div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.4rem', color: 'var(--text-main)' }}>
                Audited Verification
              </h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.5, margin: 0 }}>
                Every license, certificate, and trade skill is examined and approved by authorized evaluators before receiving the verified badge.
              </p>
            </div>

            <div className="card" style={{ padding: '1.5rem', borderTop: '3px solid var(--verified-green)' }}>
              <div style={{ width: '38px', height: '38px', borderRadius: '8px', background: 'var(--verified-bg)', color: 'var(--verified-green)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.85rem' }}>
                <Navigation size={20} />
              </div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.4rem', color: 'var(--text-main)' }}>
                Live Proximity Search
              </h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.5, margin: 0 }}>
                Calculate precise driving distances to find available workers closest to your home, workplace, or emergency job site.
              </p>
            </div>

            <div className="card" style={{ padding: '1.5rem', borderTop: '3px solid var(--info-blue)' }}>
              <div style={{ width: '38px', height: '38px', borderRadius: '8px', background: 'var(--info-bg)', color: 'var(--info-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.85rem' }}>
                <Briefcase size={20} />
              </div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.4rem', color: 'var(--text-main)' }}>
                Transparent Work Ledger
              </h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.5, margin: 0 }}>
                Assign jobs, review timestamped photo submissions of completed work, and sign off directly with clear proof.
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* Featured Trades (Clean Grid) */}
      <section style={{ padding: '3.5rem 1.5rem', background: 'var(--bg-primary)', borderBottom: '1px solid var(--border-color)' }}>
        <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
            <h2 style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.4rem' }}>
              Explore Skilled Trades
            </h2>
            <p style={{ fontSize: '0.92rem', color: 'var(--text-muted)' }}>
              Browse verified technicians ready for hire across specialized categories.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.25rem' }}>
            {FEATURED_TRADES.map((trade) => (
              <div key={trade.id} className="card" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.65rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <span style={{ fontSize: '1.4rem' }}>{trade.icon}</span>
                      <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
                        {trade.label}
                      </h3>
                    </div>
                    <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--primary)', background: 'var(--primary-light)', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>
                      {trade.tag}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: '1.25rem' }}>
                    {trade.desc}
                  </p>
                </div>
                <Link
                  to={`/workers?trade=${trade.id}`}
                  className="btn btn-outline btn-sm"
                  style={{ width: '100%', justifyContent: 'center', gap: '0.4rem', fontWeight: 700 }}
                >
                  <span>View {trade.label}s</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works (Simple 3 Steps) */}
      <section id="how-it-works" style={{ padding: '3.5rem 1.5rem', background: 'var(--bg-card)', borderBottom: '1px solid var(--border-color)' }}>
        <div style={{ maxWidth: '900px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
            <h2 style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.4rem' }}>
              How SKILLLEDGER Works
            </h2>
            <p style={{ fontSize: '0.92rem', color: 'var(--text-muted)' }}>
              Three straightforward steps from discovery to verified sign-off.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem' }}>
            <div style={{ textAlign: 'center', padding: '1rem' }}>
              <div style={{ width: '42px', height: '42px', borderRadius: '50%', background: 'var(--primary-gradient)', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem', fontWeight: 800, fontSize: '1.1rem' }}>
                1
              </div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.35rem', color: 'var(--text-main)' }}>
                Search & Filter
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                Filter skilled professionals by trade, distance, and verified audit badges.
              </p>
            </div>

            <div style={{ textAlign: 'center', padding: '1rem' }}>
              <div style={{ width: '42px', height: '42px', borderRadius: '50%', background: 'var(--primary-gradient)', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem', fontWeight: 800, fontSize: '1.1rem' }}>
                2
              </div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.35rem', color: 'var(--text-main)' }}>
                Assign & Execute
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                Give work orders, communicate schedule, and track work progress.
              </p>
            </div>

            <div style={{ textAlign: 'center', padding: '1rem' }}>
              <div style={{ width: '42px', height: '42px', borderRadius: '50%', background: 'var(--primary-gradient)', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem', fontWeight: 800, fontSize: '1.1rem' }}>
                3
              </div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.35rem', color: 'var(--text-main)' }}>
                Verify & Sign-off
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                Inspect uploaded work completion photos and confirm finished jobs on the ledger.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Clean Call To Action Bar */}
      <section style={{ padding: '3.5rem 1.5rem', background: 'var(--bg-primary)', textAlign: 'center' }}>
        <div style={{ maxWidth: '650px', margin: '0 auto' }}>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.75rem' }}>
            Ready to find verified tradespeople?
          </h2>
          <p style={{ fontSize: '0.95rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
            Discover trusted plumbers, electricians, and technicians in your area today.
          </p>
          <div style={{ display: 'inline-flex', gap: '0.85rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            <Link to="/workers" className="btn btn-primary" style={{ padding: '0.65rem 1.5rem', fontWeight: 700 }}>
              <Search size={16} />
              <span>Browse All Workers</span>
            </Link>
            <Link to="/register" className="btn btn-outline" style={{ padding: '0.65rem 1.5rem', fontWeight: 600 }}>
              <span>Join as Worker / Client</span>
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
