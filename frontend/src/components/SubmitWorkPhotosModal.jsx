import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Camera, Upload, AlertCircle, CheckCircle2, Image as ImageIcon } from 'lucide-react';
import { api } from '../services/api';

export default function SubmitWorkPhotosModal({ job, isOpen, onClose, onSubmitted }) {
  const [photoUrl, setPhotoUrl] = useState('');
  const [caption, setCaption] = useState('Proof of Work Completed');
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState(null);
  const [uploadMode, setUploadMode] = useState('url'); // 'url' or 'file'
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  if (!isOpen || !job) return null;

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (uploadMode === 'file' && !file) {
      setError('Please select an image file to upload.');
      return;
    }

    if (uploadMode === 'url' && !photoUrl.trim()) {
      setError('Please enter a photo URL or sample image link.');
      return;
    }

    setSubmitting(true);
    try {
      let updatedJob;
      if (uploadMode === 'file' && file) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('caption', caption.trim() || 'Work Completed Proof');
        formData.append('notes', notes.trim());
        updatedJob = await api.uploadJobPhotoFile(job.id, formData);
      } else {
        updatedJob = await api.submitJobPhotos(job.id, {
          photo_url: photoUrl.trim(),
          caption: caption.trim() || 'Work Completed Proof',
          notes: notes.trim(),
        });
      }

      setSuccess(true);
      if (onSubmitted) {
        onSubmitted(updatedJob);
      }
      setTimeout(() => {
        setSuccess(false);
        onClose();
      }, 1500);
    } catch (err) {
      setError(err.message || 'Failed to submit work photos.');
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.72)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 99999,
        padding: '1rem',
      }}
      onClick={onClose}
    >
      <div
        className="card"
        style={{
          width: '100%',
          maxWidth: '520px',
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: '1.75rem',
          position: 'relative',
          animation: 'fadeIn 0.2s ease-out',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1.25rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--primary)', fontSize: '0.82rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              <Camera size={15} />
              <span>Submit Work Proof</span>
            </div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '2px' }}>
              {job.title}
            </h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              For Customer: {job.customer_name} • {job.scheduled_date || 'Flexible'}
            </p>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: '0.25rem' }}
          >
            <X size={20} />
          </button>
        </div>

        {success ? (
          <div style={{ textAlign: 'center', padding: '2rem 1rem' }}>
            <CheckCircle2 size={44} color="var(--verified-green)" style={{ margin: '0 auto 1rem auto' }} />
            <h4 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.4rem' }}>
              Photos Submitted to Customer!
            </h4>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              The customer can now inspect your photos and mark the job as complete.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            {error && (
              <div className="alert alert-error" style={{ marginBottom: '1rem', fontSize: '0.82rem' }}>
                <AlertCircle size={15} />
                <span>{error}</span>
              </div>
            )}

            {/* Upload Method Switcher */}
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
              <button
                type="button"
                onClick={() => setUploadMode('url')}
                className={`btn btn-sm ${uploadMode === 'url' ? 'btn-primary' : 'btn-outline'}`}
                style={{ flex: 1, fontSize: '0.8rem', justifyContent: 'center' }}
              >
                <ImageIcon size={14} />
                <span>Image Link / URL</span>
              </button>
              <button
                type="button"
                onClick={() => setUploadMode('file')}
                className={`btn btn-sm ${uploadMode === 'file' ? 'btn-primary' : 'btn-outline'}`}
                style={{ flex: 1, fontSize: '0.8rem', justifyContent: 'center' }}
              >
                <Upload size={14} />
                <span>Upload From Device</span>
              </button>
            </div>

            {uploadMode === 'url' ? (
              <div className="form-group" style={{ marginBottom: '0.9rem' }}>
                <label className="form-label" style={{ fontSize: '0.82rem' }}>Photo URL *</label>
                <input
                  type="url"
                  required={uploadMode === 'url'}
                  className="form-control"
                  placeholder="https://images.unsplash.com/... or image link"
                  value={photoUrl}
                  onChange={(e) => setPhotoUrl(e.target.value)}
                />
                <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.4rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => setPhotoUrl('https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=600&q=80')}
                    style={{ fontSize: '0.72rem', background: '#f1f5f9', border: 'none', padding: '0.2rem 0.5rem', borderRadius: '4px', cursor: 'pointer', color: 'var(--text-muted)' }}
                  >
                    + Sample Plumbing Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhotoUrl('https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=600&q=80')}
                    style={{ fontSize: '0.72rem', background: '#f1f5f9', border: 'none', padding: '0.2rem 0.5rem', borderRadius: '4px', cursor: 'pointer', color: 'var(--text-muted)' }}
                  >
                    + Sample Electrical Photo
                  </button>
                </div>
              </div>
            ) : (
              <div className="form-group" style={{ marginBottom: '0.9rem' }}>
                <label className="form-label" style={{ fontSize: '0.82rem' }}>Select Photo File *</label>
                <input
                  type="file"
                  accept="image/*"
                  required={uploadMode === 'file'}
                  className="form-control"
                  onChange={handleFileChange}
                />
              </div>
            )}

            <div className="form-group" style={{ marginBottom: '0.9rem' }}>
              <label className="form-label" style={{ fontSize: '0.82rem' }}>Photo Caption</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. Completed P-trap replacement & pressure tested"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
              />
            </div>

            <div className="form-group" style={{ marginBottom: '1.25rem' }}>
              <label className="form-label" style={{ fontSize: '0.82rem' }}>Notes for Customer</label>
              <textarea
                rows={2}
                className="form-control"
                placeholder="Details on what you did, materials used, or maintenance tips..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', borderTop: '1px solid #f1f5f9', paddingTop: '1rem' }}>
              <button type="button" onClick={onClose} className="btn btn-outline btn-sm">
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn btn-primary btn-sm" style={{ fontWeight: 700 }}>
                {submitting ? 'Submitting...' : 'Submit Work Proof'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}
