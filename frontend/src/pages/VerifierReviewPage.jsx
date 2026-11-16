import React, { useState, useEffect } from 'react';
import {
  CheckSquare, Search, Filter, Eye, Download,
  CheckCircle2, AlertCircle, XCircle, Clock
} from 'lucide-react';
import { api } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import EvidenceModal from '../components/EvidenceModal';

export default function VerifierReviewPage() {
  const [reviews, setReviews] = useState([]);
  const [filteredReviews, setFilteredReviews] = useState([]);
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedEvidence, setSelectedEvidence] = useState(null);

  const loadReviews = async () => {
    try {
      const data = await api.getAllEvidenceReviews();
      setReviews(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, []);

  useEffect(() => {
    let result = [...reviews];

    if (activeTab !== 'all') {
      if (activeTab === 'pending') {
        result = result.filter((r) => r.status === 'pending' || r.status === 'under_review');
      } else {
        result = result.filter((r) => r.status === activeTab);
      }
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (r) =>
          r.worker_name?.toLowerCase().includes(q) ||
          r.skill_name?.toLowerCase().includes(q) ||
          r.skill_category?.toLowerCase().includes(q) ||
          String(r.id).includes(q)
      );
    }

    setFilteredReviews(result);
  }, [reviews, activeTab, searchQuery]);

  const handleReviewSubmit = async (evidenceId, reviewData) => {
    await api.reviewEvidence(evidenceId, reviewData);
    await loadReviews();
  };

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: '1.75rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a' }}>
          Evidence Verification Station
        </h1>
        <p style={{ fontSize: '0.9rem', color: '#64748b', marginTop: '4px' }}>
          Review submitted trade certifications, test results, and practical evidence. Every review action is permanently audited.
        </p>
      </div>

      {error && (
        <div className="alert alert-error">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {/* Tabs & Search Filter Row */}
      <div className="card" style={{ padding: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          {/* Status Tabs */}
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {['all', 'pending', 'verified', 'rejected', 'info_requested'].map((tab) => {
              const label =
                tab === 'all'
                  ? 'All Reviews'
                  : tab === 'pending'
                  ? 'Pending'
                  : tab === 'info_requested'
                  ? 'Info Requested'
                  : tab.charAt(0).toUpperCase() + tab.slice(1);

              const count =
                tab === 'all'
                  ? reviews.length
                  : tab === 'pending'
                  ? reviews.filter((r) => r.status === 'pending' || r.status === 'under_review').length
                  : reviews.filter((r) => r.status === tab).length;

              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`btn btn-sm ${activeTab === tab ? 'btn-primary' : 'btn-outline'}`}
                >
                  <span>{label}</span>
                  <span style={{ fontSize: '0.72rem', background: activeTab === tab ? 'rgba(255,255,255,0.25)' : '#e2e8f0', padding: '0.1rem 0.4rem', borderRadius: '9999px', marginLeft: '2px' }}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search Box */}
          <div style={{ position: 'relative', width: '280px' }}>
            <input
              type="text"
              className="form-control"
              style={{ paddingLeft: '2.3rem', fontSize: '0.85rem' }}
              placeholder="Search by worker or skill..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <Search size={15} color="#94a3b8" style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)' }} />
          </div>
        </div>
      </div>

      {/* Reviews Table */}
      {loading ? (
        <div style={{ color: '#64748b' }}>Loading review queue...</div>
      ) : filteredReviews.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3.5rem 1.5rem', color: '#64748b' }}>
          <CheckSquare size={36} color="#94a3b8" style={{ margin: '0 auto 0.75rem' }} />
          <h4 style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.25rem' }}>
            No Submissions Found
          </h4>
          <p style={{ fontSize: '0.85rem' }}>
            No evidence records matched your current filter or search criteria.
          </p>
        </div>
      ) : (
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Worker Name</th>
                <th>Skill Name & Category</th>
                <th>Evidence Attachment</th>
                <th>Submitted Date</th>
                <th>Current Status</th>
                <th style={{ textAlign: 'right' }}>Review Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredReviews.map((r) => (
                <tr key={r.id}>
                  <td style={{ fontWeight: 600, color: 'var(--primary)' }}>#{r.id}</td>
                  <td>
                    <div style={{ fontWeight: 600, color: '#0f172a' }}>{r.worker_name}</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                      {r.worker_headline?.slice(0, 35)}...
                    </div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{r.skill_name}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--primary)' }}>{r.skill_category}</div>
                  </td>
                  <td>
                    <div style={{ fontSize: '0.825rem', color: '#1e293b' }}>{r.file_name}</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                      {(r.file_size / 1024).toFixed(1)} KB
                    </div>
                  </td>
                  <td style={{ fontSize: '0.825rem', color: '#64748b' }}>
                    {new Date(r.submitted_at).toLocaleDateString()}
                  </td>
                  <td>
                    <StatusBadge status={r.status} size="sm" />
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      type="button"
                      onClick={() => setSelectedEvidence(r)}
                      className="btn btn-primary btn-sm"
                    >
                      <Eye size={13} />
                      <span>View Evidence</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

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
