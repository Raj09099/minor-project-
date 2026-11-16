import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  Briefcase, CheckCircle2, Clock, Search,
  Phone, Calendar, Sparkles, Camera, Check,
  ArrowRight, User
} from 'lucide-react';
import { api, getFileUrl } from '../services/api';
import WorkerCard from '../components/WorkerCard';

export default function EmployerDashboard() {
  const [customerJobs, setCustomerJobs] = useState([]);
  const [recentWorkers, setRecentWorkers] = useState([]);
  const [activeTab, setActiveTab] = useState('works'); // 'works' or 'workers'
  const [workFilter, setWorkFilter] = useState('all'); // 'all', 'needs_approval', 'completed'
  const [completingJob, setCompletingJob] = useState(null);
  const [completionNotes, setCompletionNotes] = useState('Work inspected and approved. Great quality service!');
  const [submittingComplete, setSubmittingComplete] = useState(false);
  const [completeSuccess, setCompleteSuccess] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    try {
      const [jobsData, workersData] = await Promise.all([
        api.getCustomerJobs(),
        api.searchWorkers({ verified_only: false }),
      ]);
      setCustomerJobs(jobsData || []);
      setRecentWorkers((workersData || []).slice(0, 4));
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleMarkComplete = async (e) => {
    e.preventDefault();
    if (!completingJob) return;

    setSubmittingComplete(true);
    setCompleteSuccess('');
    try {
      const updated = await api.completeJob(completingJob.id, {
        completion_notes: completionNotes.trim(),
      });
      setCustomerJobs((prev) => prev.map((j) => (j.id === updated.id ? updated : j)));
      setCompleteSuccess(`Work order #${completingJob.id} marked as complete!`);
      setTimeout(() => {
        setCompletingJob(null);
        setCompleteSuccess('');
      }, 1200);
      loadData();
    } catch (err) {
      alert(`Error marking job complete: ${err.message}`);
    } finally {
      setSubmittingComplete(false);
    }
  };

  const handleToggleSave = async (workerId) => {
    try {
      const worker = recentWorkers.find((w) => w.id === workerId);
      if (worker?.is_saved) {
        await api.removeSavedProfile(workerId);
      } else {
        await api.saveProfile(workerId);
      }
      loadData();
    } catch (err) {
      alert(`Shortlist error: ${err.message}`);
    }
  };

  if (loading) {
    return <div style={{ color: 'var(--text-muted)', padding: '2.5rem', textAlign: 'center' }}>Loading your dashboard...</div>;
  }

  if (error) {
    return <div className="alert alert-error">{error}</div>;
  }

  const completedJobs = customerJobs.filter((j) => j.status === 'completed');
  const needsApprovalJobs = customerJobs.filter((j) => j.status === 'photos_submitted');
  const activeJobs = customerJobs.filter((j) => j.status === 'assigned');

  const filteredJobs = customerJobs.filter((j) => {
    if (workFilter === 'needs_approval') return j.status === 'photos_submitted';
    if (workFilter === 'completed') return j.status === 'completed';
    return true;
  });

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto' }}>
      {/* Top Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--primary)', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            <Sparkles size={13} />
            <span>SKILLLEDGER • Customer Workspace</span>
          </div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', margin: '2px 0 0 0' }}>
            Customer Dashboard
          </h1>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
            Manage assigned work orders, inspect completed photos, and sign off.
          </p>
        </div>

        <Link to="/workers" className="btn btn-primary" style={{ fontWeight: 700 }}>
          <Search size={16} />
          <span>Hire Skilled Worker</span>
        </Link>
      </div>

      {/* 3 Metric Summary Cards */}
      <div className="stats-grid" style={{ marginBottom: '1.75rem' }}>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'var(--primary-light)', color: 'var(--primary)' }}>
            <Briefcase size={20} />
          </div>
          <div className="stat-info">
            <div className="stat-value">{customerJobs.length}</div>
            <div className="stat-label">Total Works Given</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#fef3c7', color: '#d97706' }}>
            <Clock size={20} />
          </div>
          <div className="stat-info">
            <div className="stat-value">{needsApprovalJobs.length + activeJobs.length}</div>
            <div className="stat-label">In Progress / Review</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'var(--verified-bg)', color: 'var(--verified-green)' }}>
            <CheckCircle2 size={20} />
          </div>
          <div className="stat-info">
            <div className="stat-value">{completedJobs.length}</div>
            <div className="stat-label">Completed Works</div>
          </div>
        </div>
      </div>

      {/* Main Tabs */}
      <div style={{ display: 'flex', borderBottom: '2px solid var(--border-color)', marginBottom: '1.25rem', gap: '1.5rem' }}>
        <button
          onClick={() => setActiveTab('works')}
          style={{
            background: 'none',
            border: 'none',
            padding: '0.65rem 0.2rem',
            fontSize: '0.95rem',
            fontWeight: activeTab === 'works' ? 800 : 600,
            color: activeTab === 'works' ? 'var(--primary)' : 'var(--text-muted)',
            borderBottom: activeTab === 'works' ? '3px solid var(--primary)' : '3px solid transparent',
            marginBottom: '-2px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
          }}
        >
          <Briefcase size={16} />
          <span>My Works ({customerJobs.length})</span>
          {needsApprovalJobs.length > 0 && (
            <span style={{ fontSize: '0.72rem', background: '#f59e0b', color: '#ffffff', padding: '0.1rem 0.45rem', borderRadius: '9999px', fontWeight: 800 }}>
              {needsApprovalJobs.length} Needs Review
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('workers')}
          style={{
            background: 'none',
            border: 'none',
            padding: '0.65rem 0.2rem',
            fontSize: '0.95rem',
            fontWeight: activeTab === 'workers' ? 800 : 600,
            color: activeTab === 'workers' ? 'var(--primary)' : 'var(--text-muted)',
            borderBottom: activeTab === 'workers' ? '3px solid var(--primary)' : '3px solid transparent',
            marginBottom: '-2px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
          }}
        >
          <Search size={16} />
          <span>Discover Workers</span>
        </button>
      </div>

      {/* Tab 1: My Works */}
      {activeTab === 'works' && (
        <div>
          {/* Subfilter Pills */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '1.25rem' }}>
            <button
              onClick={() => setWorkFilter('all')}
              className={`btn btn-sm ${workFilter === 'all' ? 'btn-primary' : 'btn-outline'}`}
              style={{ fontSize: '0.78rem', padding: '0.25rem 0.65rem' }}
            >
              All ({customerJobs.length})
            </button>
            <button
              onClick={() => setWorkFilter('needs_approval')}
              className={`btn btn-sm ${workFilter === 'needs_approval' ? 'btn-primary' : 'btn-outline'}`}
              style={{ fontSize: '0.78rem', padding: '0.25rem 0.65rem' }}
            >
              Needs Sign-off ({needsApprovalJobs.length})
            </button>
            <button
              onClick={() => setWorkFilter('completed')}
              className={`btn btn-sm ${workFilter === 'completed' ? 'btn-primary' : 'btn-outline'}`}
              style={{ fontSize: '0.78rem', padding: '0.25rem 0.65rem' }}
            >
              Completed ({completedJobs.length})
            </button>
          </div>

          {filteredJobs.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '3rem 1.5rem', color: 'var(--text-muted)' }}>
              <Briefcase size={38} color="var(--primary)" style={{ margin: '0 auto 0.75rem', opacity: 0.8 }} />
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.3rem' }}>
                No work orders found
              </h3>
              <p style={{ fontSize: '0.85rem', maxWidth: '380px', margin: '0 auto 1.25rem' }}>
                Browse verified plumbers, electricians, and technicians to give your first job.
              </p>
              <Link to="/workers" className="btn btn-primary btn-sm" style={{ fontWeight: 700 }}>
                Find Nearby Workers
              </Link>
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
                    {/* Top Row: Title, Trade, Status */}
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                            {job.title}
                          </h3>
                          <span style={{ fontSize: '0.72rem', fontWeight: 700, background: 'var(--bg-primary)', color: 'var(--text-muted)', padding: '0.15rem 0.5rem', borderRadius: '4px', textTransform: 'capitalize' }}>
                            {job.trade}
                          </span>
                        </div>

                        {/* Worker metadata */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', marginTop: '0.35rem', flexWrap: 'wrap', fontSize: '0.82rem' }}>
                          <Link to={`/profile/${job.worker_id}`} style={{ fontWeight: 700, color: 'var(--primary)', textDecoration: 'none' }}>
                            👤 {job.worker_name}
                          </Link>
                          {job.worker_phone && (
                            <a href={`tel:${job.worker_phone}`} style={{ color: 'var(--text-muted)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                              <Phone size={12} color="var(--primary)" />
                              <span>{job.worker_phone}</span>
                            </a>
                          )}
                          {job.scheduled_date && (
                            <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                              <Calendar size={12} />
                              <span>{job.scheduled_date}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Status Tag */}
                      <div>
                        {isCompleted ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', background: 'var(--verified-bg)', color: 'var(--verified-green)', padding: '0.3rem 0.65rem', borderRadius: '9999px', fontSize: '0.78rem', fontWeight: 700, border: '1px solid var(--verified-border)' }}>
                            <CheckCircle2 size={13} />
                            <span>Completed & Confirmed</span>
                          </span>
                        ) : isPhotosSubmitted ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', background: '#fef3c7', color: '#d97706', padding: '0.3rem 0.65rem', borderRadius: '9999px', fontSize: '0.78rem', fontWeight: 700, border: '1px solid #fde68a' }}>
                            <Camera size={13} />
                            <span>Photos Submitted — Ready to Sign off</span>
                          </span>
                        ) : (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', background: 'var(--primary-light)', color: 'var(--primary)', padding: '0.3rem 0.65rem', borderRadius: '9999px', fontSize: '0.78rem', fontWeight: 700, border: '1px solid var(--primary-border)' }}>
                            <Clock size={13} />
                            <span>In Progress</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Short Description */}
                    <p style={{ fontSize: '0.86rem', color: 'var(--text-main)', lineHeight: 1.45, margin: '0 0 0.85rem 0', background: 'var(--bg-primary)', padding: '0.65rem 0.85rem', borderRadius: '8px' }}>
                      {job.description}
                    </p>

                    {/* Submitted Work Photos Strip (if any) */}
                    {job.photos && job.photos.length > 0 && (
                      <div style={{ background: isPhotosSubmitted ? '#fffbeb' : 'var(--bg-primary)', border: `1px solid ${isPhotosSubmitted ? '#fde68a' : 'var(--border-color)'}`, borderRadius: '8px', padding: '0.75rem', marginBottom: '0.85rem' }}>
                        <div style={{ fontSize: '0.78rem', fontWeight: 700, color: isPhotosSubmitted ? '#b45309' : 'var(--text-main)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <Camera size={13} />
                          <span>Submitted Photos ({job.photos.length})</span>
                        </div>
                        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                          {job.photos.map((p) => (
                            <a key={p.id} href={getFileUrl(p.photo_url)} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
                              <img
                                src={getFileUrl(p.photo_url)}
                                alt={p.caption || 'Proof'}
                                style={{ width: '90px', height: '65px', borderRadius: '6px', objectFit: 'cover', border: '1px solid var(--border-color)', display: 'block' }}
                                onError={(e) => {
                                  e.target.onerror = null;
                                  e.target.src = 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=600&q=80';
                                }}
                              />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Bottom Action / Remarks */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border-color)' }}>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {isCompleted && job.completion_notes ? (
                          <span><strong>Your sign-off:</strong> "{job.completion_notes}"</span>
                        ) : isPhotosSubmitted ? (
                          <span style={{ color: '#b45309', fontWeight: 600 }}>Please inspect photos and sign off completion.</span>
                        ) : (
                          <span>Worker is currently completing this job order.</span>
                        )}
                      </div>

                      {isPhotosSubmitted && (
                        <button
                          type="button"
                          onClick={() => {
                            setCompletingJob(job);
                            setCompletionNotes('Work inspected and approved. Great quality service!');
                          }}
                          className="btn btn-primary btn-sm"
                          style={{ fontWeight: 700, background: 'var(--verified-green)', borderColor: 'var(--verified-green)' }}
                        >
                          <CheckCircle2 size={14} />
                          <span>Inspect & Confirm Completion</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Discover Workers */}
      {activeTab === 'workers' && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '1rem' }}>
            {recentWorkers.map((worker) => (
              <WorkerCard
                key={worker.id}
                worker={worker}
                isSaved={worker.is_saved}
                onToggleSave={handleToggleSave}
              />
            ))}
          </div>
        </div>
      )}

      {/* Portal Confirmation Modal */}
      {completingJob &&
        createPortal(
          <div
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(15, 23, 42, 0.65)',
              backdropFilter: 'blur(6px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 99999,
              padding: '1rem',
            }}
            onClick={() => setCompletingJob(null)}
          >
            <div
              className="card"
              style={{
                width: '100%',
                maxWidth: '440px',
                padding: '1.5rem',
                position: 'relative',
                boxShadow: 'var(--shadow-lg)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
                <div style={{ width: '44px', height: '44px', borderRadius: '50%', background: 'var(--verified-bg)', color: 'var(--verified-green)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.5rem' }}>
                  <CheckCircle2 size={24} />
                </div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                  Confirm Work Completion
                </h3>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                  Job: <strong>{completingJob.title}</strong>
                </p>
              </div>

              {completeSuccess ? (
                <div style={{ textAlign: 'center', padding: '1rem', color: 'var(--verified-green)', fontWeight: 700 }}>
                  {completeSuccess}
                </div>
              ) : (
                <form onSubmit={handleMarkComplete}>
                  <div className="form-group" style={{ marginBottom: '1rem' }}>
                    <label className="form-label" style={{ fontSize: '0.8rem' }}>
                      Sign-off Notes / Review
                    </label>
                    <textarea
                      rows={2}
                      className="form-control"
                      value={completionNotes}
                      onChange={(e) => setCompletionNotes(e.target.value)}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      onClick={() => setCompletingJob(null)}
                      className="btn btn-outline btn-sm"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submittingComplete}
                      className="btn btn-primary btn-sm"
                      style={{ fontWeight: 700, background: 'var(--verified-green)', borderColor: 'var(--verified-green)' }}
                    >
                      {submittingComplete ? 'Saving...' : 'Confirm & Complete'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
