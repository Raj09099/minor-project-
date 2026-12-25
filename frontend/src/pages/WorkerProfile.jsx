import React, { useState, useEffect } from 'react';
import { User, MapPin, Mail, Phone, GraduationCap, Shield, CheckCircle, AlertCircle, Save, Trash2 } from 'lucide-react';
import { api, getFileUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function WorkerProfile() {
  const { logout } = useAuth();
  const [formData, setFormData] = useState({
    headline: '',
    hourly_rate: '',
    bio: '',
    location: '',
    contact_email: '',
    contact_phone: '',
    education: '',
    profile_visibility: 'public',
    profile_photo: '',
  });
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const data = await api.getWorkerProfile();
        setFullName(data.full_name);
        setFormData({
          headline: data.headline || '',
          hourly_rate: data.hourly_rate || '₹500 - ₹750 / hr',
          bio: data.bio || '',
          location: data.location || '',
          contact_email: data.contact_email || '',
          contact_phone: data.contact_phone || '',
          education: data.education || '',
          profile_visibility: data.profile_visibility || 'public',
          profile_photo: data.profile_photo || '',
        });
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setMessage('');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      await api.updateWorkerProfile(formData);
      setMessage('Profile updated successfully!');
    } catch (err) {
      setError(err.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (window.confirm('Are you sure you want to permanently delete your account? All your uploaded credentials, skills, and profile data will be permanently wiped.')) {
      try {
        await api.deleteAccount();
        logout();
        window.location.href = '/';
      } catch (err) {
        setError(err.message || 'Failed to delete account.');
      }
    }
  };

  if (loading) {
    return <div style={{ color: '#64748b' }}>Loading profile information...</div>;
  }

  return (
    <div style={{ maxWidth: '800px' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a' }}>My Professional Profile</h1>
        <p style={{ fontSize: '0.9rem', color: '#64748b', marginTop: '4px' }}>
          Manage your verified skill ledger identity, background, and privacy visibility.
        </p>
      </div>

      {message && (
        <div className="alert alert-success">
          <CheckCircle size={16} />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="alert alert-error">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="card" style={{ padding: '2rem' }}>
        {/* Basic Header Row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginBottom: '2rem', paddingBottom: '1.5rem', borderBottom: '1px solid #e2e8f0' }}>
          {formData.profile_photo ? (
            <img
              src={getFileUrl(formData.profile_photo)}
              alt={fullName}
              onError={(e) => { e.target.style.display = 'none'; }}
              style={{ width: '70px', height: '70px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #e2e8f0' }}
            />
          ) : (
            <div
              style={{
                width: '70px',
                height: '70px',
                borderRadius: '50%',
                background: 'var(--primary-light)',
                color: 'var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.5rem',
                fontWeight: 700,
                border: '1.5px solid var(--primary-border)',
              }}
            >
              {fullName ? fullName[0] : 'W'}
            </div>
          )}

          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0f172a' }}>{fullName}</h2>
            <div className="form-group" style={{ margin: '0.5rem 0 0 0' }}>
              <input
                type="text"
                name="profile_photo"
                className="form-control"
                style={{ fontSize: '0.8rem', padding: '0.4rem 0.6rem' }}
                placeholder="Profile Photo Image URL (e.g. Unsplash or avatar URL)"
                value={formData.profile_photo}
                onChange={handleChange}
              />
            </div>
          </div>
        </div>

        {/* Headline */}
        <div className="form-group">
          <label className="form-label">Professional Headline</label>
          <input
            type="text"
            name="headline"
            className="form-control"
            placeholder="e.g. Licensed Master Electrician | Commercial & Residential Systems"
            value={formData.headline}
            onChange={handleChange}
          />
          <span style={{ fontSize: '0.75rem', color: '#64748b' }}>A concise summary of your core trade specialization.</span>
        </div>

        {/* Hourly Rate (₹ INR) */}
        <div className="form-group">
          <label className="form-label">Expected Hourly Rate (₹ INR)</label>
          <input
            type="text"
            name="hourly_rate"
            className="form-control"
            placeholder="e.g. ₹500 / hr or ₹450 - ₹750 / hr"
            value={formData.hourly_rate}
            onChange={handleChange}
          />
          <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Your hourly rate or rate range in Indian Rupees (₹) for client assignments.</span>
        </div>

        {/* Bio */}
        <div className="form-group">
          <label className="form-label">About Me (Bio)</label>
          <textarea
            name="bio"
            rows={4}
            className="form-control"
            placeholder="Describe your background, hands-on experience, core techniques, and work standards..."
            value={formData.bio}
            onChange={handleChange}
          />
        </div>

        {/* Location & Contact Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
          <div className="form-group">
            <label className="form-label">Location (City, State / Region)</label>
            <input
              type="text"
              name="location"
              className="form-control"
              placeholder="e.g. Austin, TX"
              value={formData.location}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Contact Email</label>
            <input
              type="email"
              name="contact_email"
              className="form-control"
              placeholder="contact@example.com"
              value={formData.contact_email}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Contact Phone</label>
            <input
              type="text"
              name="contact_phone"
              className="form-control"
              placeholder="+1 (555) 019-2834"
              value={formData.contact_phone}
              onChange={handleChange}
            />
          </div>
        </div>

        {/* Education & Training */}
        <div className="form-group">
          <label className="form-label">Education, Vocational Training, or Apprenticeships</label>
          <input
            type="text"
            name="education"
            className="form-control"
            placeholder="e.g. Associate Degree in Electrical Technology — Austin Community College (2018)"
            value={formData.education}
            onChange={handleChange}
          />
        </div>

        {/* Privacy & Visibility Settings */}
        <div style={{ background: '#f8fafc', padding: '1.25rem', borderRadius: '8px', border: '1px solid #e2e8f0', marginTop: '1.5rem', marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.5rem' }}>
            <Shield size={16} color="var(--primary)" />
            <span>Profile Privacy Settings</span>
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <select
              name="profile_visibility"
              className="form-control"
              value={formData.profile_visibility}
              onChange={handleChange}
            >
              <option value="public">Public — Anyone and registered employers can discover and view your profile</option>
              <option value="employers_only">Employers Only — Visible only to registered authenticated employers</option>
              <option value="private">Private — Profile is hidden from public worker directory</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button
            type="button"
            onClick={handleDeleteAccount}
            className="btn btn-outline btn-sm"
            style={{ color: '#dc2626', borderColor: '#fca5a5' }}
            title="Permanently remove your account and data"
          >
            <Trash2 size={15} />
            <span>Delete Account</span>
          </button>

          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={16} />
            <span>{saving ? 'Saving...' : 'Save Profile Changes'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
