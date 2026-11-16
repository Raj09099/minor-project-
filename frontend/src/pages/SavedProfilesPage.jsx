import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Trash2, ExternalLink, MapPin, ShieldCheck, Users } from 'lucide-react';
import { api } from '../services/api';
import WorkerCard from '../components/WorkerCard';

export default function SavedProfilesPage() {
  const [savedProfiles, setSavedProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadSaved = async () => {
    try {
      const data = await api.getSavedProfiles();
      setSavedProfiles(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSaved();
  }, []);

  const handleRemove = async (workerId) => {
    try {
      await api.removeSavedProfile(workerId);
      setSuccess('Candidate removed from your shortlist.');
      loadSaved();
    } catch (err) {
      setError(err.message || 'Failed to remove from shortlist.');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a' }}>
            Saved Candidates Shortlist
          </h1>
          <p style={{ fontSize: '0.9rem', color: '#64748b', marginTop: '4px' }}>
            Manage bookmarked worker profiles, review notes, and monitor verification updates.
          </p>
        </div>

        <Link to="/workers" className="btn btn-outline">
          <span>Find More Workers</span>
        </Link>
      </div>

      {success && <div className="alert alert-success">{success}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div style={{ color: '#64748b' }}>Loading shortlisted candidates...</div>
      ) : savedProfiles.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3.5rem 1.5rem' }}>
          <Bookmark size={40} color="#94a3b8" style={{ margin: '0 auto 1rem' }} />
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.5rem' }}>
            Your Shortlist is Empty
          </h3>
          <p style={{ fontSize: '0.875rem', color: '#64748b', maxWidth: '400px', margin: '0 auto 1.5rem' }}>
            Bookmark skilled workers from the directory to review their verified skills and contact them later.
          </p>
          <Link to="/workers" className="btn btn-primary">
            Browse Worker Directory
          </Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '1.5rem' }}>
          {savedProfiles.map((item) => (
            <div key={item.id} style={{ display: 'flex', flexDirection: 'column' }}>
              {item.worker && (
                <WorkerCard
                  worker={item.worker}
                  isSaved={true}
                  onToggleSave={handleRemove}
                />
              )}
              {item.notes && (
                <div style={{ background: '#f8fafc', padding: '0.65rem 0.85rem', border: '1px solid #e2e8f0', borderTop: 'none', borderRadius: '0 0 8px 8px', fontSize: '0.78rem', color: '#475569' }}>
                  <strong>Note:</strong> {item.notes}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
