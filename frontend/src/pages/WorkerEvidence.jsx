import React, { useState, useEffect } from 'react';
import {
  FileCheck2, Plus, Download, Eye, AlertCircle, CheckCircle,
  FileText, Upload, RefreshCw, X, MessageSquare, Trash2
} from 'lucide-react';
import { api, getFileUrl } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import EvidenceModal from '../components/EvidenceModal';

export default function WorkerEvidence() {
  const [evidenceList, setEvidenceList] = useState([]);
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Selected Evidence for Modal Inspection
  const [selectedEvidence, setSelectedEvidence] = useState(null);

  // Upload Modal State
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploadSkillId, setUploadSkillId] = useState('');
  const [uploadDescription, setUploadDescription] = useState('');
  const [uploadFile, setUploadFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  // Resubmit Modal State
  const [resubmitTarget, setResubmitTarget] = useState(null);
  const [resubmitDescription, setResubmitDescription] = useState('');
  const [resubmitFile, setResubmitFile] = useState(null);
  const [resubmitting, setResubmitting] = useState(false);

  const loadData = async () => {
    try {
      const [evData, skillData] = await Promise.all([
        api.getMyEvidence(),
        api.getSkills(),
      ]);
      setEvidenceList(evData);
      setSkills(skillData);
      if (skillData.length > 0) {
        setUploadSkillId(skillData[0].id);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!uploadSkillId) {
      setError('Please select a skill to attach this evidence to.');
      return;
    }
    if (!uploadFile) {
      setError('Please select a valid evidence file (PDF, Image, or Document).');
      return;
    }

    setUploading(true);
    setError('');
    const formData = new FormData();
    formData.append('skill_id', uploadSkillId);
    formData.append('description', uploadDescription);
    formData.append('file', uploadFile);

    try {
      await api.uploadEvidence(formData);
      setSuccess('Evidence uploaded successfully. It is now queued for authorized review.');
      setIsUploadOpen(false);
      setUploadDescription('');
      setUploadFile(null);
      loadData();
    } catch (err) {
      setError(err.message || 'Evidence upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleResubmitSubmit = async (e) => {
    e.preventDefault();
    setResubmitting(true);
    setError('');

    const formData = new FormData();
    if (resubmitDescription) formData.append('description', resubmitDescription);
    if (resubmitFile) formData.append('file', resubmitFile);

    try {
      await api.resubmitEvidence(resubmitTarget.id, formData);
      setSuccess('Evidence resubmitted successfully. Status reset to pending review.');
      setResubmitTarget(null);
      setResubmitFile(null);
      loadData();
    } catch (err) {
      setError(err.message || 'Resubmission failed.');
    } finally {
      setResubmitting(false);
    }
  };

  const openResubmitModal = (ev) => {
    setResubmitTarget(ev);
    setResubmitDescription(ev.description || '');
    setResubmitFile(null);
  };

  const handleDeleteEvidence = async (ev) => {
    if (!window.confirm(`Are you sure you want to delete this evidence submission for "${ev.skill_name || ev.file_name}"?`)) return;
    try {
      await api.deleteEvidence(ev.id);
      setSuccess('Evidence record deleted successfully.');
      loadData();
    } catch (err) {
      setError(err.message || 'Failed to delete evidence.');
    }
  };

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a' }}>My Work Evidence</h1>
          <p style={{ fontSize: '0.9rem', color: '#64748b', marginTop: '4px' }}>
            Upload authentic documents, certifications, and project artifacts for verifier review.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setError('');
            setIsUploadOpen(true);
          }}
          className="btn btn-primary"
          disabled={skills.length === 0}
        >
          <Upload size={16} />
          <span>Upload Evidence File</span>
        </button>
      </div>

      {skills.length === 0 && (
        <div className="alert alert-info">
          Please add at least one skill to your profile before uploading evidence.
        </div>
      )}

      {success && (
        <div className="alert alert-success">
          <CheckCircle size={16} />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="alert alert-error">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div style={{ color: '#64748b' }}>Loading evidence submissions...</div>
      ) : evidenceList.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3.5rem 1.5rem' }}>
          <FileCheck2 size={40} color="#94a3b8" style={{ margin: '0 auto 1rem' }} />
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.5rem' }}>
            No Evidence Files Uploaded
          </h3>
          <p style={{ fontSize: '0.875rem', color: '#64748b', maxWidth: '420px', margin: '0 auto 1.5rem' }}>
            To get your listed skills verified, upload supporting evidence such as licenses, inspection reports, bend test certificates, or work photos.
          </p>
          <button
            type="button"
            onClick={() => setIsUploadOpen(true)}
            className="btn btn-primary"
            disabled={skills.length === 0}
          >
            <Upload size={16} />
            <span>Upload First Evidence File</span>
          </button>
        </div>
      ) : (
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Evidence File</th>
                <th>Target Skill</th>
                <th>Submitted Date</th>
                <th>Review Status</th>
                <th>Verifier Feedback</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {evidenceList.map((ev) => {
                const latestReview = ev.reviews && ev.reviews.length > 0 ? ev.reviews[0] : null;
                const canResubmit = ev.status === 'rejected' || ev.status === 'info_requested';

                const handleDeleteEvidence = async (ev) => {
    if (!window.confirm(`Are you sure you want to delete this evidence submission for "${ev.skill_name || ev.file_name}"?`)) return;
    try {
      await api.deleteEvidence(ev.id);
      setSuccess('Evidence record deleted successfully.');
      loadData();
    } catch (err) {
      setError(err.message || 'Failed to delete evidence.');
    }
  };

  return (
                  <tr key={ev.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <FileText size={18} color="var(--primary)" flexShrink={0} />
                        <div>
                          <div style={{ fontWeight: 600, color: '#0f172a' }}>{ev.file_name}</div>
                          <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                            {(ev.file_size / 1024).toFixed(1)} KB • #{ev.id}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td>
                      <div style={{ fontWeight: 600 }}>{ev.skill_name}</div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{ev.skill_category}</div>
                    </td>

                    <td style={{ fontSize: '0.825rem', color: '#64748b' }}>
                      {new Date(ev.submitted_at).toLocaleDateString()}
                    </td>

                    <td>
                      <StatusBadge status={ev.status} size="sm" />
                    </td>

                    <td style={{ maxWidth: '240px' }}>
                      {latestReview ? (
                        <div style={{ fontSize: '0.8rem', color: '#334155' }}>
                          <span style={{ fontWeight: 600 }}>{latestReview.verifier_name}: </span>
                          <span style={{ fontStyle: 'italic' }}>
                            {latestReview.remarks ? `"${latestReview.remarks.slice(0, 50)}${latestReview.remarks.length > 50 ? '...' : ''}"` : 'Reviewed'}
                          </span>
                        </div>
                      ) : (
                        <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Awaiting verifier</span>
                      )}
                    </td>

                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.4rem', alignItems: 'center' }}>
                        <button
                          type="button"
                          onClick={() => setSelectedEvidence(ev)}
                          className="btn btn-outline btn-sm"
                          title="Inspect Details"
                        >
                          <Eye size={13} />
                          <span>View</span>
                        </button>

                        <a
                          href={getFileUrl(ev.file_path)}
                          download
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-outline btn-sm"
                          title="Download File"
                        >
                          <Download size={13} />
                        </a>

                        <button
                          type="button"
                          onClick={() => handleDeleteEvidence(ev)}
                          className="btn btn-outline btn-sm"
                          style={{ color: '#dc2626', borderColor: '#fca5a5' }}
                          title="Delete Evidence Record"
                        >
                          <Trash2 size={13} />
                        </button>

                        {canResubmit && (
                          <button
                            type="button"
                            onClick={() => openResubmitModal(ev)}
                            className="btn btn-primary btn-sm"
                            title="Resubmit Corrected Evidence"
                          >
                            <RefreshCw size={13} />
                            <span>Resubmit</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Upload Modal */}
      {isUploadOpen && (
        <div className="modal-overlay" onClick={() => setIsUploadOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' }}>
                Upload Work Evidence
              </h3>
              <button
                type="button"
                onClick={() => setIsUploadOpen(false)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#94a3b8' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Associate with Skill *</label>
                  <select
                    className="form-control"
                    value={uploadSkillId}
                    onChange={(e) => setUploadSkillId(e.target.value)}
                    required
                  >
                    {skills.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.skill_name} ({s.category})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Evidence File * (PDF, Images, DOCX - Max 10MB)</label>
                  <input
                    type="file"
                    required
                    className="form-control"
                    accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx"
                    onChange={(e) => setUploadFile(e.target.files[0])}
                  />
                  <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                    Accepted formats: PDF license documents, bend test reports, NDT certifications, code screenshots, or job site photos.
                  </span>
                </div>

                <div className="form-group">
                  <label className="form-label">Work Description & Context</label>
                  <textarea
                    rows={3}
                    className="form-control"
                    placeholder="Explain what this evidence shows (e.g. 480V switchgear replacement inspection permit signoff)..."
                    value={uploadDescription}
                    onChange={(e) => setUploadDescription(e.target.value)}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" onClick={() => setIsUploadOpen(false)} className="btn btn-outline">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={uploading}>
                  {uploading ? 'Uploading...' : 'Submit Evidence for Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Resubmit Modal */}
      {resubmitTarget && (
        <div className="modal-overlay" onClick={() => setResubmitTarget(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' }}>
                Resubmit Evidence for #{resubmitTarget.id}
              </h3>
              <button
                type="button"
                onClick={() => setResubmitTarget(null)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#94a3b8' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleResubmitSubmit}>
              <div className="modal-body">
                <div style={{ background: '#fee2e2', padding: '0.75rem', borderRadius: '6px', border: '1px solid #fecaca', marginBottom: '1rem', fontSize: '0.85rem', color: '#991b1b' }}>
                  <strong>Previous Verifier Remarks:</strong> {resubmitTarget.reviews?.[0]?.remarks || 'Revision requested.'}
                </div>

                <div className="form-group">
                  <label className="form-label">Replace Evidence File (Optional)</label>
                  <input
                    type="file"
                    className="form-control"
                    accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx"
                    onChange={(e) => setResubmitFile(e.target.files[0])}
                  />
                  <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                    Leave blank if you only want to update the work description.
                  </span>
                </div>

                <div className="form-group">
                  <label className="form-label">Updated Work Description & Clarifications</label>
                  <textarea
                    rows={4}
                    className="form-control"
                    placeholder="Provide additional details or addressed inspector concerns..."
                    value={resubmitDescription}
                    onChange={(e) => setResubmitDescription(e.target.value)}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" onClick={() => setResubmitTarget(null)} className="btn btn-outline">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={resubmitting}>
                  {resubmitting ? 'Submitting...' : 'Resubmit Evidence'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Inspect Evidence Modal */}
      {selectedEvidence && (
        <EvidenceModal
          isOpen={Boolean(selectedEvidence)}
          onClose={() => setSelectedEvidence(null)}
          evidence={selectedEvidence}
          isVerifier={false}
          onResubmitClick={openResubmitModal}
        />
      )}
    </div>
  );
}
