import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search, MapPin, X, ShieldCheck,
  RotateCcw, Users, Navigation
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import WorkerCard from '../components/WorkerCard';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const TRADES = [
  { id: 'all', label: 'All', icon: '🌐' },
  { id: 'electrician', label: 'Electrician', icon: '⚡' },
  { id: 'plumber', label: 'Plumber', icon: '🔧' },
  { id: 'carpenter', label: 'Carpenter', icon: '🪚' },
  { id: 'hvac', label: 'HVAC', icon: '❄️' },
  { id: 'mechanic', label: 'Mechanic', icon: '🚗' },
  { id: 'welder', label: 'Welder', icon: '🔩' },
  { id: 'painter', label: 'Painter', icon: '🎨' },
];

export default function FindWorkersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();

  // Filters State
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [trade, setTrade] = useState(searchParams.get('trade') || 'all');
  const [location, setLocation] = useState(searchParams.get('location') || '');
  const [userCoords, setUserCoords] = useState(null);
  const [locating, setLocating] = useState(false);
  const [maxDistance, setMaxDistance] = useState(searchParams.get('max_distance') || '');
  const [sortBy, setSortBy] = useState(searchParams.get('sort_by') || 'nearest');
  const [verifiedOnly, setVerifiedOnly] = useState(searchParams.get('verified_only') === 'true');

  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Handle URL params on initial mount
  useEffect(() => {
    const tradeParam = searchParams.get('trade');
    if (tradeParam) setTrade(tradeParam);
    const qParam = searchParams.get('q');
    if (qParam) setQuery(qParam);
    const locParam = searchParams.get('location');
    if (locParam) setLocation(locParam);
  }, [searchParams]);

  const fetchWorkers = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.searchWorkers({
        query: query.trim(),
        trade: trade === 'all' ? null : trade,
        location: location.trim(),
        lat: userCoords?.lat,
        lng: userCoords?.lng,
        max_distance_km: maxDistance ? parseFloat(maxDistance) : null,
        sort_by: sortBy === 'nearest' && userCoords ? 'distance' : (sortBy === 'verified' ? 'verified' : (sortBy === 'exp' ? 'experience' : null)),
        verified_only: verifiedOnly,
      });
      setWorkers(data);
    } catch (err) {
      setError(err.message || 'Failed to search workers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkers();
  }, [trade, verifiedOnly, maxDistance, sortBy, userCoords]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchWorkers();
  };

  const handleUseMyLocation = () => {
    setLocating(true);
    if (!navigator.geolocation) {
      setUserCoords({ lat: 30.2672, lng: -97.7431 });
      setLocation('Austin, TX');
      setSortBy('nearest');
      setLocating(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setSortBy('nearest');
        setLocation('My Location');
        setLocating(false);
      },
      () => {
        setUserCoords({ lat: 30.2672, lng: -97.7431 });
        setSortBy('nearest');
        setLocation('Austin, TX');
        setLocating(false);
      },
      { timeout: 6000 }
    );
  };

  const handleClearFilters = () => {
    setQuery('');
    setTrade('all');
    setLocation('');
    setUserCoords(null);
    setMaxDistance('');
    setSortBy('nearest');
    setVerifiedOnly(false);
    setSearchParams({});
    api.searchWorkers({}).then(setWorkers).catch((err) => {
      setError(err.message || 'Failed to load workers.');
    });
  };

  const handleTradeSelect = (tradeId) => {
    setTrade(tradeId);
    const newParams = new URLSearchParams(searchParams);
    if (tradeId === 'all') {
      newParams.delete('trade');
    } else {
      newParams.set('trade', tradeId);
    }
    setSearchParams(newParams);
  };

  const handleToggleSave = async (workerId) => {
    if (!user) {
      alert('Please log in to save workers.');
      return;
    }
    try {
      const target = workers.find((w) => w.id === workerId);
      if (target?.is_saved) {
        await api.removeSavedProfile(workerId);
      } else {
        await api.saveProfile(workerId);
      }
      fetchWorkers();
    } catch (err) {
      alert(`Error: ${err.message}`);
    }
  };

  const hasActiveFilters = Boolean(
    query || trade !== 'all' || location || userCoords || maxDistance || verifiedOnly || sortBy !== 'nearest'
  );

  return (
    <div className="app-container">
      <Navbar />

      <main className="main-content" style={{ background: '#f8fafc', padding: '2rem 1.25rem', minHeight: '80vh' }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
          
          {/* Header */}
          <div style={{ marginBottom: '1.5rem' }}>
            <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-main)', margin: '0 0 0.35rem 0' }}>
              Find Workers
            </h1>
            <p style={{ fontSize: '0.95rem', color: 'var(--text-muted)', margin: 0 }}>
              Search and hire verified local workers.
            </p>
          </div>

          {/* Trade Chips */}
          <div style={{ marginBottom: '1.25rem' }}>
            <div className="trade-chips-container">
              {TRADES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`trade-chip ${trade === t.id ? 'active' : ''}`}
                  onClick={() => handleTradeSelect(t.id)}
                >
                  <span>{t.icon}</span>
                  <span>{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Search & Filter Bar */}
          <div className="card" style={{ padding: '1.1rem 1.25rem', marginBottom: '1.5rem', background: '#ffffff', borderRadius: '12px' }}>
            <form onSubmit={handleSearchSubmit}>
              {/* Main inputs row */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem', marginBottom: '0.85rem' }}>
                
                {/* Search query */}
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    className="form-control"
                    style={{ paddingLeft: '2.3rem' }}
                    placeholder="Search name or skill..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                  <Search size={16} color="var(--text-light)" style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)' }} />
                </div>

                {/* Location + Near Me */}
                <div style={{ display: 'flex', gap: '0.4rem', position: 'relative' }}>
                  <div style={{ position: 'relative', flex: 1 }}>
                    <input
                      type="text"
                      className="form-control"
                      style={{ paddingLeft: '2.3rem', paddingRight: location ? '2rem' : '0.75rem' }}
                      placeholder="City or area..."
                      value={location}
                      onChange={(e) => {
                        setLocation(e.target.value);
                        if (userCoords) setUserCoords(null);
                      }}
                    />
                    <MapPin size={16} color="var(--primary)" style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)' }} />
                    {location && (
                      <button
                        type="button"
                        onClick={() => { setLocation(''); setUserCoords(null); }}
                        style={{ position: 'absolute', right: '0.6rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleUseMyLocation}
                    className="btn btn-outline btn-sm"
                    style={{
                      flexShrink: 0,
                      background: userCoords ? 'var(--primary-light)' : '#ffffff',
                      color: userCoords ? 'var(--primary)' : 'var(--text-main)',
                      borderColor: userCoords ? 'var(--primary-border)' : 'var(--border-color)',
                      whiteSpace: 'nowrap',
                      gap: '0.35rem'
                    }}
                    title="Find workers near me"
                  >
                    <Navigation size={13} color="var(--primary)" />
                    <span>{locating ? 'Locating...' : (userCoords ? 'Near Me ✓' : 'Near Me')}</span>
                  </button>
                </div>

                {/* Submit button */}
                <button type="submit" className="btn btn-primary" style={{ fontWeight: 600 }}>
                  <Search size={15} />
                  <span>Search</span>
                </button>
              </div>

              {/* Secondary quick filters row */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', borderTop: '1px solid #f1f5f9', paddingTop: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  {/* Distance radius */}
                  <select
                    className="form-control"
                    style={{ width: 'auto', padding: '0.35rem 0.65rem', fontSize: '0.82rem' }}
                    value={maxDistance}
                    onChange={(e) => setMaxDistance(e.target.value)}
                  >
                    <option value="">Any distance</option>
                    <option value="5">Within 5 km</option>
                    <option value="15">Within 15 km</option>
                    <option value="30">Within 30 km</option>
                    <option value="50">Within 50 km</option>
                  </select>

                  {/* Sort */}
                  <select
                    className="form-control"
                    style={{ width: 'auto', padding: '0.35rem 0.65rem', fontSize: '0.82rem' }}
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                  >
                    <option value="nearest">Nearest</option>
                    <option value="verified">Most verified</option>
                    <option value="exp">Experience</option>
                  </select>

                  {/* Verified Only */}
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 600, color: 'var(--verified-green)' }}>
                    <input
                      type="checkbox"
                      checked={verifiedOnly}
                      onChange={(e) => setVerifiedOnly(e.target.checked)}
                    />
                    <ShieldCheck size={15} />
                    <span>Verified only</span>
                  </label>
                </div>

                {/* Reset button */}
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="btn btn-outline btn-sm"
                    style={{ fontSize: '0.78rem', padding: '0.3rem 0.6rem', gap: '0.3rem' }}
                  >
                    <RotateCcw size={12} />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Results count header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
              <strong>{workers.length}</strong> {workers.length === 1 ? 'worker' : 'workers'} found
            </span>

            {trade !== 'all' && (
              <button
                type="button"
                onClick={() => handleTradeSelect('all')}
                style={{ fontSize: '0.8rem', color: 'var(--primary)', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}
              >
                Clear trade filter ✕
              </button>
            )}
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          {/* Workers list / grid */}
          {loading ? (
            <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '3.5rem 1rem', fontSize: '0.9rem' }}>
              Loading workers...
            </div>
          ) : workers.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '3rem 1.5rem', background: '#ffffff', borderRadius: '12px' }}>
              <Users size={36} color="var(--primary-border)" style={{ margin: '0 auto 0.75rem' }} />
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.35rem' }}>
                No workers found
              </h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', maxWidth: '360px', margin: '0 auto 1.25rem' }}>
                Try changing your search keywords or clearing filters.
              </p>
              <button type="button" onClick={handleClearFilters} className="btn btn-outline btn-sm">
                Reset Filters
              </button>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.25rem' }}>
              {workers.map((worker) => (
                <WorkerCard
                  key={worker.id}
                  worker={worker}
                  isSaved={worker.is_saved}
                  onToggleSave={handleToggleSave}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
