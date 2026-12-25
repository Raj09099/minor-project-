import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck, Clock, CheckCircle2, Camera,
  Phone, Calendar, User, Sparkles, ExternalLink,
  IndianRupee, Briefcase, Award
} from 'lucide-react';
import { api, getFileUrl } from '../services/api';
import SubmitWorkPhotosModal from '../components/SubmitWorkPhotosModal';

export default function WorkerDashboard() {
  const [profile, setProfile] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'active', 'completed'
  const [selectedJobForPhotos, setSelectedJobForPhotos] = useState(null);
  const [submittingVerification, setSubmittingVerification] = useState(false);
  const [verificationFeedback, setVerificationFeedback] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Quick profile edit toggle
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [editForm, setEditForm] = useState({
    headline: '',
    hourly_rate: '',
    location: '',
    contact_phone: '',
    bio: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState('');

  const loadData = async () => {
    try {
      const [profData, jobsData] = await Promise.all([
        api.getWorkerProfile(),
        api.getWorkerJobs(),
      ]);
      setProfile(profData);
      setJobs(jobsData || []);
      setEditForm({
        headline: profData.headline || '',
        hourly_rate: profData.hourly_rate || '₹500 - ₹750 / hr',
        location: profData.location || '',
        contact_phone: profData.contact_phone || '',
        bio: profData.bio || '',
      });
    } catch (err) {
      setError(err.message || 'Failed to load worker dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmitVerification = async () => {
    setSubmittingVerification(true);
    setVerificationFeedback('');
    try {
      const updated = await api.submitWorkerVerification();
      setProfile(updated);
      setVerificationFeedback('Profile submitted successfully! An evaluator will review your credentials.');
    } catch (err) {
      setVerificationFeedback(err.message || 'Failed to submit verification.');
    } finally {
      setSubmittingVerification(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileSuccess('');
    try {
      const updated = await api.updateWorkerProfile(editForm);
      setProfile(updated);
      setProfileSuccess('Profile updated successfully!');
      setTimeout(() => setProfileSuccess(''), 2000);
    } catch (err) {
      alert(`Error updating profile: ${err.message}`);
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePhotosSubmitted = (updatedJob) => {
    setJobs((prev) => prev.map((j) => (j.id === updatedJob.id ? updatedJob : j)));
    loadData();
  };

  if (loading) {
    return <div style={{ color: 'var(--text-muted)', padding: '2.5rem', textAlign: 'center' }}>Loading worker dashboard...</div>;
  }

  if (error) {
    return <div className="alert alert-error">{error}</div>;
  }

  const completedJobs = jobs.filter((j) => j.status === 'completed');
  const activeJobs = jobs.filter((j) => j.status === 'assigned' || j.status === 'photos_submitted');

  const filteredJobs = jobs.filter((j) => {
    if (activeTab === 'active') return j.status === 'assigned' || j.status === 'photos_submitted';
    if (activeTab === 'completed') return j.status === 'completed';
    return true;
  });

  const verificationStatus = profile?.verification_status || 'unsubmitted';

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--primary)', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            <Sparkles size={13} />
            <span>SKILLLEDGER • Worker Workspace</span>
          </div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', margin: '2px 0 0 0' }}>
            {profile?.full_name || 'Worker Dashboard'}
          </h1>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
            {profile?.headline || 'Skilled Technician'} • {profile?.location || 'Local Area'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={() => setShowEditProfile(!showEditProfile)}
            className="btn btn-outline btn-sm"
          >
            <User size={14} />
            <span>{showEditProfile ? 'Close Edit' : 'Edit Quick Profile'}</span>
          </button>
          {profile?.id && (
            <Link to={`/profile/${profile.id}`} className="btn btn-outline btn-sm" target="_blank">
              <span>Public Profile</span>
              <ExternalLink size={13} />
            </Link>
          )}
        </div>
      </div>

      {/* 4 Metric Cards */}
      <div className="stats-grid" style={{ marginBottom: '1.75rem' }}>
        <div className="stat-card">
          <div className="stat-icon" style={{
            background: verificationStatus === 'verified' ? 'var(--verified-bg)' : '#fef3c7',
            color: verificationStatus === 'verified' ? 'var(--verified-green)' : '#d97706'
          }}>
            <ShieldCheck size={20} />
          </div>
          <div className="stat-info">
            <div className="stat-value" style={{ fontSize: '1.15rem', textTransform: 'capitalize' }}>
              {verificationStatus}
            </div>
            <div className="stat-label">Audit Status</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'var(--primary-light)', color: 'var(--primary)' }}>
            <IndianRupee size={20} />
          </div>
          <div className="stat-info">
            <div className="stat-value" style={{ fontSize: '1.15rem' }}>
              {profile?.hourly_rate || '₹500 - ₹750 / hr'}
            </div>
            <div className="stat-label">Hourly Rate</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#fef3c7', color: '#d97706' }}>
            <Clock size={20} />
          </div>
          <div className="stat-info">
            <div className="stat-value">{activeJobs.length}</div>
            <div className="stat-label">Active Orders</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'var(--verified-bg)', color: 'var(--verified-green)' }}>
            <CheckCircle2 size={20} />
          </div>
          <div className="stat-info">
            <div className="stat-value">{completedJobs.length}</div>
            <div className="stat-label">Completed Jobs</div>
          </div>
        </div>
      </div>

      {/* Verification submission prompt if not verified */}
      {verificationStatus !== 'verified' && (
        <div className="card" style={{ padding: '1rem 1.25rem', marginBottom: '1.5rem', borderLeft: '4px solid #f59e0b', background: '#fffbeb', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#92400e' }}>
              Verification Status: {verificationStatus === 'pending' ? 'Under Review' : 'Action Required'}
            </div>
            <p style={{ fontSize: '0.82rem', color: '#b45309', margin: '2px 0 0 0' }}>
              {verificationStatus === 'pending'
                ? 'Your uploaded documents are being examined by an authorized verifier.'
                : 'Submit your profile & certificates for evaluation to earn the verified badge.'}
            </p>
            {verificationFeedback && (
              <div style={{ fontSize: '0.8rem', color: 'var(--verified-green)', marginTop: '4px', fontWeight: 600 }}>
                {verificationFeedback}
              </div>
            )}
          </div>

          {verificationStatus !== 'pending' && (
            <button
              type="button"
              onClick={handleSubmitVerification}
              disabled={submittingVerification}
              className="btn btn-primary btn-sm"
              style={{ fontWeight: 700, background: '#d97706', borderColor: '#d97706' }}
            >
              {submittingVerification ? 'Submitting...' : 'Submit for Verification'}
            </button>
          )}
        </div>
      )}

      {/* Quick Profile Drawer */}
      {showEditProfile && (
        <div className="card" style={{ padding: '1.25rem', marginBottom: '1.75rem', animation: 'fadeIn 0.2s ease-out' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '1rem' }}>
            Quick Profile Settings
          </h3>

          {profileSuccess && (
            <div className="alert alert-success" style={{ marginBottom: '1rem', padding: '0.5rem 0.75rem', fontSize: '0.82rem' }}>
              {profileSuccess}
            </div>
          )}

          <form onSubmit={handleSaveProfile}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem', marginBottom: '0.75rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontSize: '0.78rem' }}>Headline / Title</label>
                <input
                  type="text"
                  className="form-control"
                  value={editForm.headline}
                  onChange={(e) => setEditForm({ ...editForm, headline: e.target.value })}
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontSize: '0.78rem' }}>Hourly Rate (₹ INR)</label>
                <input
                  type="text"
                  className="form-control"
                  value={editForm.hourly_rate}
                  onChange={(e) => setEditForm({ ...editForm, hourly_rate: e.target.value })}
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontSize: '0.78rem' }}>Location</label>
                <input
                  type="text"
                  className="form-control"
                  value={editForm.location}
                  onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontSize: '0.78rem' }}>Phone</label>
                <input
                  type="tel"
                  className="form-control"
                  value={editForm.contact_phone}
                  onChange={(e) => setEditForm({ ...editForm, contact_phone: e.target.value })}
                />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '0.85rem' }}>
              <label className="form-label" style={{ fontSize: '0.78rem' }}>Bio</label>
              <textarea
                rows={2}
                className="form-control"
                value={editForm.bio}
                onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button type="submit" disabled={savingProfile} className="btn btn-primary btn-sm" style={{ fontWeight: 700 }}>
                {savingProfile ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Work Orders List */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
              Work Orders from Customers
            </h2>
          </div>

          {/* Subfilter Pills */}
          <div style={{ display: 'flex', gap: '0.35rem' }}>
            <button
              onClick={() => setActiveTab('all')}
              className={`btn btn-sm ${activeTab === 'all' ? 'btn-primary' : 'btn-outline'}`}
              style={{ fontSize: '0.78rem', padding: '0.25rem 0.65rem' }}
            >
              All ({jobs.length})
            </button>
            <button
              onClick={() => setActiveTab('active')}
              className={`btn btn-sm ${activeTab === 'active' ? 'btn-primary' : 'btn-outline'}`}
              style={{ fontSize: '0.78rem', padding: '0.25rem 0.65rem' }}
            >
              Active ({activeJobs.length})
            </button>
            <button
              onClick={() => setActiveTab('completed')}
              className={`btn btn-sm ${activeTab === 'completed' ? 'btn-primary' : 'btn-outline'}`}
              style={{ fontSize: '0.78rem', padding: '0.25rem 0.65rem' }}
            >
              Completed ({completedJobs.length})
            </button>
          </div>
        </div>

        {filteredJobs.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '2.5rem 1.5rem', color: 'var(--text-muted)' }}>
            <Briefcase size={34} color="var(--primary)" style={{ margin: '0 auto 0.5rem', opacity: 0.8 }} />
            <p style={{ margin: 0, fontSize: '0.9rem' }}>No job orders in this view.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {filteredJobs.map((job) => {
              const isCompleted = job.status === 'completed';
              const isPhotosSubmitted = job.status === 'photos_submitted';

              return (
                <div
                  key={job.id}
                  className="card"
                  style={{
                    padding: '1.25rem',
                    borderLeft: isCompleted
                      ? '4px solid var(--verified-green)'
                      : isPhotosSubmitted
                      ? '4px solid #f59e0b'
                      : '4px solid var(--primary)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.65rem' }}>
                    <div>
                      <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                        {job.title}
                      </h3>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', marginTop: '0.35rem', flexWrap: 'wrap', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>Client: {job.customer_name}</span>
                        {job.scheduled_date && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                            <Calendar size={12} />
                            <span>{job.scheduled_date}</span>
                          </span>
                        )}
                        <span style={{ textTransform: 'capitalize' }}>Trade: {job.trade}</span>
                      </div>
                    </div>

                    <div>
                      {isCompleted ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', background: 'var(--verified-bg)', color: 'var(--verified-green)', padding: '0.25rem 0.65rem', borderRadius: '9999px', fontSize: '0.76rem', fontWeight: 700 }}>
                          <CheckCircle2 size={13} />
                          <span>Completed</span>
                        </span>
                      ) : isPhotosSubmitted ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', background: '#fef3c7', color: '#d97706', padding: '0.25rem 0.65rem', borderRadius: '9999px', fontSize: '0.76rem', fontWeight: 700 }}>
                          <Camera size={13} />
                          <span>Photos Under Customer Review</span>
                        </span>
                      ) : (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', background: 'var(--primary-light)', color: 'var(--primary)', padding: '0.25rem 0.65rem', borderRadius: '9999px', fontSize: '0.76rem', fontWeight: 700 }}>
                          <Clock size={13} />
                          <span>Active / In Progress</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <p style={{ fontSize: '0.85rem', color: 'var(--text-main)', margin: '0 0 0.75rem 0', background: 'var(--bg-primary)', padding: '0.65rem 0.85rem', borderRadius: '8px' }}>
                    {job.description}
                  </p>

                  {/* Uploaded photo thumbnails */}
                  {job.photos && job.photos.length > 0 && (
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
                      {job.photos.map((p) => (
                        <a key={p.id} href={getFileUrl(p.photo_url)} target="_blank" rel="noreferrer">
                          <img
                            src={getFileUrl(p.photo_url)}
                            alt="Proof"
                            style={{ width: '80px', height: '55px', borderRadius: '6px', objectFit: 'cover', border: '1px solid var(--border-color)', display: 'block' }}
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=600&q=80';
                            }}
                          />
                        </a>
                      ))}
                    </div>
                  )}

                  {/* Actions / Feedback */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border-color)' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {isCompleted && job.completion_notes ? (
                        <span><strong>Client review:</strong> "{job.completion_notes}"</span>
                      ) : isPhotosSubmitted ? (
                        <span>Customer has been notified to review and complete.</span>
                      ) : (
                        <span>Upload photos of your completed work once finished.</span>
                      )}
                    </div>

                    {!isCompleted && (
                      <button
                        type="button"
                        onClick={() => setSelectedJobForPhotos(job)}
                        className="btn btn-primary btn-sm"
                        style={{ fontWeight: 700, gap: '0.35rem' }}
                      >
                        <Camera size={14} />
                        <span>{isPhotosSubmitted ? 'Upload More Proof' : 'Upload Work Photos'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal to Upload Work Photos */}
      {selectedJobForPhotos && (
        <SubmitWorkPhotosModal
          job={selectedJobForPhotos}
          isOpen={Boolean(selectedJobForPhotos)}
          onClose={() => setSelectedJobForPhotos(null)}
          onSubmitted={handlePhotosSubmitted}
        />
      )}
    </div>
  );
}
