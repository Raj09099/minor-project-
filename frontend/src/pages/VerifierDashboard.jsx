import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Shield, CheckSquare, Clock, CheckCircle2, XCircle,
  AlertCircle, FileText, ArrowRight, Eye, User
} from 'lucide-react';
import { api } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import EvidenceModal from '../components/EvidenceModal';

export default function VerifierDashboard() {
  const [stats, setStats] = useState(null);
  const [pendingSubmissions, setPendingSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedEvidence, setSelectedEvidence] = useState(null);

  const loadData = async () => {
    try {
      const [statsData, pendingData] = await Promise.all([
        api.getVerificationStats(),
        api.getPendingEvidence(),
      ]);
      setStats(statsData);
      setPendingSubmissions(pendingData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleReviewSubmit = async (evidenceId, reviewData) => {
    await api.reviewEvidence(evidenceId, reviewData);
    await loadData();
  };

  if (loading) {
    return <div style={{ color: '#64748b' }}>Loading verifier metrics and review queue...</div>;
  }

  if (error) {
    return <div className="alert alert-error">{error}</div>;
  }

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a' }}>
            Verifier Evaluation Workspace
          </h1>
          <p style={{ fontSize: '0.9rem', color: '#64748b', marginTop: '4px' }}>
            Authorized evaluation station for authenticating worker credentials and work evidence.
          </p>
        </div>

        <Link to="/verifier/reviews" className="btn btn-primary">
          <CheckSquare size={16} />
          <span>Full Review Queue</span>
        </Link>
      </div>

      {/* 4 Metrics Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#fef3c7', color: '#d97706' }}>
            <Clock size={22} />
          </div>
          <div className="stat-info">
            <div className="stat-value">{stats?.pending_submissions || 0}</div>
            <div className="stat-label">Pending Reviews</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'var(--primary-light)', color: 'var(--primary)' }}>
            <CheckSquare size={22} />
          </div>
          <div className="stat-info">
            <div className="stat-value">{stats?.completed_reviews || 0}</div>
            <div className="stat-label">Completed Reviews</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#dcfce7', color: '#16a34a' }}>
            <CheckCircle2 size={22} />
          </div>
          <div className="stat-info">
            <div className="stat-value">{stats?.verified_submissions || 0}</div>
            <div className="stat-label">Verified Submissions</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#fee2e2', color: '#dc2626' }}>
            <XCircle size={22} />
          </div>
          <div className="stat-info">
            <div className="stat-value">{stats?.rejected_submissions || 0}</div>
            <div className="stat-label">Rejected Submissions</div>
          </div>
        </div>
      </div>

      {/* Pending Evidence Submissions Table */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a' }}>
              Pending Evidence Awaiting Evaluation
            </h3>
            <p style={{ fontSize: '0.8rem', color: '#64748b' }}>
              Submissions require careful examination of documents and adherence to trade verification standards.
            </p>
          </div>
          <Link to="/verifier/reviews" style={{ fontSize: '0.825rem', color: 'var(--primary)', fontWeight: 600 }}>
            View All ({pendingSubmissions.length})
          </Link>
        </div>

        {pendingSubmissions.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem 1.5rem', color: '#64748b' }}>
            <CheckCircle2 size={36} color="#16a34a" style={{ margin: '0 auto 0.75rem' }} />
            <h4 style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.25rem' }}>
              Evaluation Queue is Clear
            </h4>
            <p style={{ fontSize: '0.85rem' }}>There are currently no evidence submissions pending review.</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Submission ID</th>
                  <th>Worker Name</th>
                  <th>Claimed Skill</th>
                  <th>Submitted Date</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {pendingSubmissions.map((sub) => (
                  <tr key={sub.id}>
                    <td style={{ fontWeight: 600, color: 'var(--primary)' }}>#{sub.id}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{sub.worker_name}</div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{sub.worker_headline?.slice(0, 35)}...</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{sub.skill_name}</div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{sub.skill_category}</div>
                    </td>
                    <td style={{ fontSize: '0.825rem', color: '#64748b' }}>
                      {new Date(sub.submitted_at).toLocaleDateString()}
                    </td>
                    <td>
                      <StatusBadge status={sub.status} size="sm" />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        onClick={() => setSelectedEvidence(sub)}
                        className="btn btn-primary btn-sm"
                      >
                        <Eye size={13} />
                        <span>Review Evidence</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Review Modal */}
      {selectedEvidence && (
        <EvidenceModal
          isOpen={Boolean(selectedEvidence)}
          onClose={() => setSelectedEvidence(null)}
          evidence={selectedEvidence}
          isVerifier={true}
          onReviewSubmit={handleReviewSubmit}
        />
      )}
    </div>
  );
}
