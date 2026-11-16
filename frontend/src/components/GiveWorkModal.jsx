import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Briefcase, Calendar, MapPin, Phone, AlertCircle, CheckCircle2, Sparkles } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';

export default function GiveWorkModal({ worker, isOpen, onClose, onJobCreated }) {
  const { user, quickDemoLogin } = useAuth();
  const [formData, setFormData] = useState({
    title: '',
    trade: worker?.headline?.split('|')[0]?.trim() || 'General Trade',
    description: '',
    scheduled_date: '',
    customer_address: '',
    customer_phone: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  if (!isOpen || !worker) return null;

  const isCustomer = user && (user.role === 'employer' || user.role === 'customer');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.description.trim()) {
      setError('Please provide a title and job description.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const res = await api.createJob({
        worker_id: worker.id,
        title: formData.title.trim(),
        trade: formData.trade.trim(),
        description: formData.description.trim(),
        scheduled_date: formData.scheduled_date.trim() || 'Flexible',
        customer_address: formData.customer_address.trim() || 'Address to be coordinated',
        customer_phone: formData.customer_phone.trim(),
      });
      setSuccess(true);
      if (onJobCreated) {
        onJobCreated(res);
      }
      setTimeout(() => {
        setSuccess(false);
        onClose();
      }, 1800);
    } catch (err) {
      setError(err.message || 'Failed to create work order.');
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
          maxWidth: '560px',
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
              <Sparkles size={14} />
              <span>Give Work Order</span>
            </div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '2px' }}>
              Assign Job to {worker.full_name}
            </h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              {worker.headline || 'Skilled Trade Professional'} • {worker.location}
            </p>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: '0.25rem' }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Auth check: Must be logged in as Customer */}
        {!user ? (
          <div style={{ textAlign: 'center', padding: '1.5rem 1rem' }}>
            <AlertCircle size={36} color="var(--primary)" style={{ margin: '0 auto 0.75rem auto' }} />
            <h4 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.5rem' }}>Customer Account Required</h4>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
              Please log in as a Customer to assign jobs and review submitted work photos.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await quickDemoLogin('employer');
                  } catch (err) {
                    setError(err.message);
                  }
                }}
                className="btn btn-primary btn-sm"
              >
                ⚡ 1-Click Demo Customer Login
              </button>
              <Link to="/login" className="btn btn-outline btn-sm">Manual Log In</Link>
            </div>
          </div>
        ) : !isCustomer ? (
          <div style={{ textAlign: 'center', padding: '1.5rem 1rem' }}>
            <AlertCircle size={36} color="#d97706" style={{ margin: '0 auto 0.75rem auto' }} />
            <h4 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.5rem' }}>Currently Signed In as {user.role}</h4>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
              Only Customer accounts can give work orders. Please sign in with a Customer profile.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await quickDemoLogin('employer');
                  } catch (err) {
                    setError(err.message);
                  }
                }}
                className="btn btn-primary btn-sm"
              >
                ⚡ Switch to Customer Demo
              </button>
              <Link to="/login" className="btn btn-outline btn-sm">Switch Account</Link>
            </div>
          </div>
        ) : success ? (
          <div style={{ textAlign: 'center', padding: '2rem 1rem' }}>
            <CheckCircle2 size={48} color="var(--verified-green)" style={{ margin: '0 auto 1rem auto' }} />
            <h4 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.5rem' }}>
              Work Order Sent Successfully!
            </h4>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
              {worker.full_name} will see this job in their Worker Dashboard. Once completed, they will submit photos for your approval.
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

            <div className="form-group" style={{ marginBottom: '0.9rem' }}>
              <label className="form-label" style={{ fontSize: '0.82rem' }}>Job Title *</label>
              <input
                type="text"
                name="title"
                required
                className="form-control"
                placeholder="e.g. Fix Kitchen Sink Leak & Install P-Trap"
                value={formData.title}
                onChange={handleChange}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.9rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontSize: '0.82rem' }}>Trade / Category</label>
                <input
                  type="text"
                  name="trade"
                  className="form-control"
                  placeholder="e.g. Plumbing, Electrical"
                  value={formData.trade}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontSize: '0.82rem' }}>Preferred Date / Time</label>
                <input
                  type="text"
                  name="scheduled_date"
                  className="form-control"
                  placeholder="e.g. Tomorrow 10:00 AM"
                  value={formData.scheduled_date}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '0.9rem' }}>
              <label className="form-label" style={{ fontSize: '0.82rem' }}>Job Description & Instructions *</label>
              <textarea
                name="description"
                required
                rows={3}
                className="form-control"
                placeholder="Describe what needs repair, installation, or servicing..."
                value={formData.description}
                onChange={handleChange}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontSize: '0.82rem' }}>Service Address</label>
                <input
                  type="text"
                  name="customer_address"
                  className="form-control"
                  placeholder="Street, City, State"
                  value={formData.customer_address}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontSize: '0.82rem' }}>Your Contact Phone</label>
                <input
                  type="tel"
                  name="customer_phone"
                  className="form-control"
                  placeholder="e.g. +1 (512) 555-0199"
                  value={formData.customer_phone}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', borderTop: '1px solid #f1f5f9', paddingTop: '1rem' }}>
              <button type="button" onClick={onClose} className="btn btn-outline btn-sm">
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn btn-primary btn-sm" style={{ fontWeight: 700 }}>
                {submitting ? 'Assigning...' : 'Assign Work Order'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}
