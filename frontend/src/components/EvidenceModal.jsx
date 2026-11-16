import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, ExternalLink, Download, FileText, CheckCircle2, AlertTriangle, XCircle, Clock } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { getFileUrl } from '../services/api';

export default function EvidenceModal({
  isOpen,
  onClose,
  evidence,
  isVerifier = false,
  onReviewSubmit = null,
  onResubmitClick = null,
}) {
  if (!isOpen || !evidence) return null;

  const [decision, setDecision] = useState('verified');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleReview = async (e) => {
    e.preventDefault();
    if ((decision === 'rejected' || decision === 'info_requested') && !remarks.trim()) {
      setError(`Remarks and rationale are required when decision is "${decision}".`);
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await onReviewSubmit(evidence.id, { decision, remarks: remarks.trim() });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const isImage = evidence.file_type?.startsWith('image/') || /\.(jpg|jpeg|png|webp)$/i.test(evidence.file_name);
  const isPdf = evidence.file_type?.includes('pdf') || /\.pdf$/i.test(evidence.file_name);

  return createPortal(
    <div className="modal-overlay" style={{ zIndex: 99999, backgroundColor: 'rgba(15, 23, 42, 0.72)', backdropFilter: 'blur(6px)' }} onClick={onClose}>
      <div className="modal-content" style={{ maxWidth: '650px' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>EVIDENCE RECORD #{evidence.id}</div>
            <h3 style={{ fontSize: '1.15rem', color: '#0f172a' }}>{evidence.skill_name || 'Skill Evidence'}</h3>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#94a3b8' }}
          >
            <X size={20} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {error && <div className="alert alert-error">{error}</div>}

          {/* Metadata Row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
            <div>
              <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600, textTransform: 'uppercase' }}>Worker</div>
              <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>{evidence.worker_name || 'Worker'}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600, textTransform: 'uppercase' }}>Category</div>
              <div style={{ fontSize: '0.9rem' }}>{evidence.skill_category || 'Technical'}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600, textTransform: 'uppercase' }}>Current Status</div>
              <div style={{ marginTop: '2px' }}><StatusBadge status={evidence.status} /></div>
            </div>
          </div>

          {/* Description */}
          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: '0.3rem' }}>
              Work & Evidence Description:
            </div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.6, background: '#ffffff', padding: '0.85rem', borderRadius: '6px', border: '1px solid #e2e8f0', color: '#1e293b' }}>
              {evidence.description || 'No detailed work description provided.'}
            </div>
          </div>

          {/* File Attachment Card */}
          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: '0.4rem' }}>
              Submitted Document / Asset:
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.85rem 1rem', background: '#f1f5f9', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <FileText size={22} color="var(--primary)" />
                <div>
                  <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#0f172a' }}>{evidence.file_name}</div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                    Type: {evidence.file_type || 'Document'} • Size: {(evidence.file_size / 1024).toFixed(1)} KB
                  </div>
                </div>
              </div>
              <a
                href={getFileUrl(evidence.file_path)}
                target="_blank"
                rel="noreferrer"
                download
                className="btn btn-outline btn-sm"
                style={{ background: '#ffffff' }}
              >
                <Download size={14} />
                <span>Download / Inspect</span>
              </a>
            </div>
          </div>

          {/* Review History / Remarks */}
          {evidence.reviews && evidence.reviews.length > 0 && (
            <div>
              <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: '0.4rem' }}>
                Verifier Audit Records:
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {evidence.reviews.map((r) => (
                  <div key={r.id} style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '6px', border: '1px solid #e2e8f0', fontSize: '0.825rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                      <span style={{ fontWeight: 600 }}>{r.verifier_name}</span>
                      <span style={{ color: '#64748b' }}>{new Date(r.reviewed_at).toLocaleDateString()}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                      <StatusBadge status={r.decision} size="sm" />
                    </div>
                    {r.remarks && <p style={{ color: '#334155', fontStyle: 'italic' }}>"{r.remarks}"</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Verifier Review Form */}
          {isVerifier && (
            <form onSubmit={handleReview} style={{ borderTop: '1px solid #e2e8f0', paddingTop: '1.25rem' }}>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 600, color: '#0f172a', marginBottom: '0.75rem' }}>
                Authorized Verification Decision
              </h4>

              <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem' }}>
                <label style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.65rem 0.85rem', border: `1px solid ${decision === 'verified' ? '#16a34a' : '#cbd5e1'}`, borderRadius: '6px', background: decision === 'verified' ? '#dcfce7' : '#ffffff', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 500 }}>
                  <input type="radio" name="decision" value="verified" checked={decision === 'verified'} onChange={() => setDecision('verified')} />
                  <span>Verify Evidence</span>
                </label>

                <label style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.65rem 0.85rem', border: `1px solid ${decision === 'rejected' ? '#dc2626' : '#cbd5e1'}`, borderRadius: '6px', background: decision === 'rejected' ? '#fee2e2' : '#ffffff', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 500 }}>
                  <input type="radio" name="decision" value="rejected" checked={decision === 'rejected'} onChange={() => setDecision('rejected')} />
                  <span>Reject Evidence</span>
                </label>

                <label style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.65rem 0.85rem', border: `1px solid ${decision === 'info_requested' ? '#0284c7' : '#cbd5e1'}`, borderRadius: '6px', background: decision === 'info_requested' ? '#e0f2fe' : '#ffffff', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 500 }}>
                  <input type="radio" name="decision" value="info_requested" checked={decision === 'info_requested'} onChange={() => setDecision('info_requested')} />
                  <span>Request More Info</span>
                </label>
              </div>

              <div className="form-group">
                <label className="form-label">
                  Verifier Remarks & Audit Findings {decision !== 'verified' && <span style={{ color: '#dc2626' }}>* (Required)</span>}
                </label>
                <textarea
                  className="form-control"
                  rows={3}
                  placeholder={decision === 'verified' ? 'Enter notes or verification basis (e.g. state license registry checked)...' : 'Provide specific reasons or missing details required...'}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button type="button" onClick={onClose} className="btn btn-outline">Cancel</button>
                <button type="submit" className={`btn ${decision === 'verified' ? 'btn-success' : (decision === 'rejected' ? 'btn-danger' : 'btn-primary')}`} disabled={submitting}>
                  {submitting ? 'Submitting...' : `Submit Review: ${decision.toUpperCase()}`}
                </button>
              </div>
            </form>
          )}

          {/* Worker Resubmit Option if Rejected/Info Requested */}
          {!isVerifier && (evidence.status === 'rejected' || evidence.status === 'info_requested') && onResubmitClick && (
            <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '1rem', display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  onClose();
                  onResubmitClick(evidence);
                }}
              >
                Resubmit New Evidence File
              </button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
