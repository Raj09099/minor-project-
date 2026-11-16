import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Users, Search, ExternalLink, MapPin, ShieldCheck, Award, CheckCircle2, AlertCircle, Clock, Check } from 'lucide-react';
import { api } from '../services/api';
import StatusBadge from '../components/StatusBadge';

export default function VerifierWorkersPage() {
  const [workers, setWorkers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  const fetchWorkers = async () => {
    try {
      const data = await api.getVerifierWorkers();
      setWorkers(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkers();
  }, []);

  const handleVerifyWorker = async (workerId) => {
    try {
      await api.updateWorkerVerificationStatus(workerId, {
        status: 'verified',
        remarks: 'Worker profile and credentials approved by evaluator.',
      });
      setActionSuccess('Worker profile successfully marked as Verified!');
      setTimeout(() => setActionSuccess(''), 2500);
      fetchWorkers();
    } catch (err) {
      alert(`Verification error: ${err.message}`);
    }
  };

  const pendingWorkers = workers.filter((w) => w.verification_status === 'pending');

  const filtered = workers.filter(
    (w) =>
      w.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      w.headline?.toLowerCase().includes(search.toLowerCase()) ||
      w.location?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div style={{ marginBottom: '1.75rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a' }}>
          Registered Worker Profiles & Verification
        </h1>
        <p style={{ fontSize: '0.9rem', color: '#64748b', marginTop: '4px' }}>
          Audit skilled workers, review profiles submitted for verification, and approve authenticated profiles.
        </p>
      </div>

      {actionSuccess && (
        <div className="alert alert-success" style={{ marginBottom: '1.5rem' }}>
          <CheckCircle2 size={16} />
          <span>{actionSuccess}</span>
        </div>
      )}

      {/* Pending Worker Profile Submissions Section */}
      {pendingWorkers.length > 0 && (
        <div className="card" style={{ marginBottom: '2rem', padding: '1.5rem', background: '#fffbeb', border: '1.5px solid #fde68a' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', color: '#b45309', fontWeight: 800, fontSize: '1.05rem' }}>
            <Clock size={18} />
            <span>Worker Profiles Awaiting Verification ({pendingWorkers.length})</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1rem' }}>
            {pendingWorkers.map((pw) => (
              <div key={pw.id} style={{ background: '#ffffff', borderRadius: '8px', padding: '1rem', border: '1px solid #fde68a', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
                    <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#fef3c7', color: '#b45309', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>
                      {pw.full_name?.[0] || 'W'}
                    </div>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700 }}>{pw.full_name}</h4>
                      <span style={{ fontSize: '0.75rem', color: '#64748b' }}>{pw.location || 'Location Unspecified'}</span>
                    </div>
                  </div>
                  <p style={{ fontSize: '0.8rem', color: '#334155', marginBottom: '0.75rem' }}>
                    {pw.headline || 'Skilled Specialist'}
                  </p>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', borderTop: '1px solid #f1f5f9', paddingTop: '0.65rem' }}>
                  <Link to={`/profile/${pw.id}`} target="_blank" className="btn btn-outline btn-sm" style={{ flex: 1, fontSize: '0.75rem', justifyContent: 'center' }}>
                    <span>Inspect</span>
                    <ExternalLink size={12} />
                  </Link>
                  <button
                    onClick={() => handleVerifyWorker(pw.id)}
                    className="btn btn-primary btn-sm"
                    style={{ flex: 1, fontSize: '0.75rem', fontWeight: 700, background: 'var(--verified-green)', borderColor: 'var(--verified-green)', justifyContent: 'center' }}
                  >
                    <Check size={13} strokeWidth={3} />
                    <span>Approve & Verify</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Directory Filter Bar */}
      <div className="card" style={{ padding: '0.85rem 1rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ position: 'relative', width: '320px' }}>
          <input
            type="text"
            className="form-control"
            style={{ paddingLeft: '2.3rem' }}
            placeholder="Filter workers by name, trade, or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Search size={15} color="#94a3b8" style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)' }} />
        </div>
        <div style={{ fontSize: '0.85rem', color: '#64748b' }}>
          Showing <strong>{filtered.length}</strong> worker profiles
        </div>
      </div>

      {loading ? (
        <div style={{ color: '#64748b' }}>Loading worker profiles...</div>
      ) : filtered.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <Users size={36} color="#94a3b8" style={{ margin: '0 auto 0.5rem' }} />
          <p style={{ color: '#64748b' }}>No worker profiles found.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.25rem' }}>
          {filtered.map((w) => {
            const isVerified = w.verification_status === 'verified';
            const isPending = w.verification_status === 'pending';

            return (
              <div key={w.id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      {w.profile_photo ? (
                        <img
                          src={w.profile_photo}
                          alt={w.full_name}
                          onError={(e) => { e.target.style.display = 'none'; }}
                          style={{ width: '44px', height: '44px', borderRadius: '50%', objectFit: 'cover' }}
                        />
                      ) : (
                        <div style={{ width: '44px', height: '44px', borderRadius: '50%', background: 'var(--primary-light)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>
                          {w.full_name?.[0] || 'W'}
                        </div>
                      )}
                      <div>
                        <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>{w.full_name}</h3>
                        <div style={{ fontSize: '0.75rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '2px' }}>
                          <MapPin size={12} />
                          <span>{w.location || 'Location not specified'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Status Pill */}
                    {isVerified ? (
                      <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#16a34a', background: '#dcfce7', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>
                        Verified
                      </span>
                    ) : isPending ? (
                      <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#d97706', background: '#fef3c7', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>
                        Pending
                      </span>
                    ) : (
                      <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', background: '#f1f5f9', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>
                        Unsubmitted
                      </span>
                    )}
                  </div>

                  <p style={{ fontSize: '0.825rem', color: '#334155', marginBottom: '0.75rem', lineHeight: 1.4 }}>
                    {w.headline || 'Skilled Specialist'}
                  </p>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#f8fafc', padding: '0.45rem 0.65rem', borderRadius: '6px', fontSize: '0.75rem', color: '#64748b', marginBottom: '0.75rem' }}>
                    <ShieldCheck size={14} color={w.verified_skills_count > 0 ? '#16a34a' : '#94a3b8'} />
                    <span><strong>{w.verified_skills_count}</strong> Verified Skills of <strong>{w.total_skills_count}</strong> Listed</span>
                  </div>
                </div>

                <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                  <Link to={`/profile/${w.id}`} target="_blank" className="btn btn-outline btn-sm" style={{ fontSize: '0.75rem' }}>
                    <span>View Profile</span>
                    <ExternalLink size={12} />
                  </Link>

                  {!isVerified && (
                    <button
                      onClick={() => handleVerifyWorker(w.id)}
                      className="btn btn-primary btn-sm"
                      style={{ fontSize: '0.75rem', fontWeight: 700, background: 'var(--verified-green)', borderColor: 'var(--verified-green)' }}
                    >
                      <Check size={13} strokeWidth={3} />
                      <span>Verify Worker</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

