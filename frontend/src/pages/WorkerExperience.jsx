import React, { useState, useEffect } from 'react';
import { Briefcase, Plus, Edit2, Trash2, Calendar, Building, CheckCircle, AlertCircle, X } from 'lucide-react';
import { api } from '../services/api';

export default function WorkerExperience() {
  const [experiences, setExperiences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExp, setEditingExp] = useState(null);
  const [formData, setFormData] = useState({
    job_title: '',
    organization: '',
    start_date: '',
    end_date: '',
    is_current: false,
    description: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchProfile = async () => {
    try {
      const data = await api.getWorkerProfile();
      setExperiences(data.experiences || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const openAddModal = () => {
    setEditingExp(null);
    setFormData({
      job_title: '',
      organization: '',
      start_date: '',
      end_date: '',
      is_current: false,
      description: '',
    });
    setIsModalOpen(true);
    setError('');
  };

  const openEditModal = (exp) => {
    setEditingExp(exp);
    setFormData({
      job_title: exp.job_title,
      organization: exp.organization,
      start_date: exp.start_date,
      end_date: exp.end_date || '',
      is_current: Boolean(exp.is_current),
      description: exp.description || '',
    });
    setIsModalOpen(true);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.job_title.trim() || !formData.organization.trim() || !formData.start_date.trim()) {
      setError('Job title, organization, and start date are required.');
      return;
    }
    setSubmitting(true);
    setError('');

    const payload = {
      ...formData,
      end_date: formData.is_current ? null : formData.end_date,
    };

    try {
      if (editingExp) {
        await api.updateExperience(editingExp.id, payload);
        setSuccess('Work experience updated successfully.');
      } else {
        await api.addExperience(payload);
        setSuccess('Work experience added to your profile.');
      }
      setIsModalOpen(false);
      fetchProfile();
    } catch (err) {
      setError(err.message || 'Operation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Are you sure you want to delete "${title}"?`)) return;
    try {
      await api.deleteExperience(id);
      setSuccess(`Experience record removed.`);
      fetchProfile();
    } catch (err) {
      setError(err.message || 'Failed to delete record.');
    }
  };

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a' }}>My Work Experience</h1>
          <p style={{ fontSize: '0.9rem', color: '#64748b', marginTop: '4px' }}>
            Document your professional employment, commercial projects, and client history.
          </p>
        </div>
        <button type="button" onClick={openAddModal} className="btn btn-primary">
          <Plus size={16} />
          <span>Add Experience</span>
        </button>
      </div>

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
        <div style={{ color: '#64748b' }}>Loading experience records...</div>
      ) : experiences.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3.5rem 1.5rem' }}>
          <Briefcase size={40} color="#94a3b8" style={{ margin: '0 auto 1rem' }} />
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.5rem' }}>
            No Experience Records Added
          </h3>
          <p style={{ fontSize: '0.875rem', color: '#64748b', maxWidth: '420px', margin: '0 auto 1.5rem' }}>
            Adding real employment or contractor experience reinforces your verified skill profile for employers.
          </p>
          <button type="button" onClick={openAddModal} className="btn btn-primary">
            <Plus size={16} />
            <span>Add First Experience</span>
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {experiences.map((exp) => (
            <div key={exp.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '1.5rem' }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.35rem' }}>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                    {exp.job_title}
                  </h3>
                  {exp.is_current && (
                    <span style={{ fontSize: '0.72rem', background: '#dcfce7', color: '#15803d', fontWeight: 600, padding: '0.15rem 0.5rem', borderRadius: '4px', border: '1px solid #bbf7d0' }}>
                      Current Role
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', fontSize: '0.85rem', color: '#64748b', marginBottom: '0.85rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <Building size={14} />
                    <span>{exp.organization}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <Calendar size={14} />
                    <span>{exp.start_date} — {exp.is_current ? 'Present' : (exp.end_date || 'N/A')}</span>
                  </div>
                </div>

                {exp.description && (
                  <p style={{ fontSize: '0.875rem', color: '#334155', lineHeight: 1.6 }}>
                    {exp.description}
                  </p>
                )}
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', marginLeft: '1rem' }}>
                <button
                  type="button"
                  onClick={() => openEditModal(exp)}
                  className="btn btn-outline btn-sm"
                  title="Edit Experience"
                >
                  <Edit2 size={13} />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(exp.id, exp.job_title)}
                  className="btn btn-danger btn-sm"
                  title="Delete Experience"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal: Add or Edit Experience */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' }}>
                {editingExp ? 'Edit Experience Record' : 'Add Work Experience'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#94a3b8' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Job Title *</label>
                  <input
                    type="text"
                    required
                    className="form-control"
                    placeholder="e.g. Lead Commercial Electrician"
                    value={formData.job_title}
                    onChange={(e) => setFormData({ ...formData, job_title: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Company, Organization, or Client *</label>
                  <input
                    type="text"
                    required
                    className="form-control"
                    placeholder="e.g. Capital City Electrical Services"
                    value={formData.organization}
                    onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Start Date *</label>
                    <input
                      type="text"
                      required
                      className="form-control"
                      placeholder="e.g. 2021-03 or Mar 2021"
                      value={formData.start_date}
                      onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">End Date</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. 2023-08 or Leave blank if current"
                      disabled={formData.is_current}
                      value={formData.end_date}
                      onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.85rem' }}>
                    <input
                      type="checkbox"
                      checked={formData.is_current}
                      onChange={(e) => setFormData({ ...formData, is_current: e.target.checked })}
                    />
                    <span>I am currently working in this role</span>
                  </label>
                </div>

                <div className="form-group">
                  <label className="form-label">Work Description & Responsibilities</label>
                  <textarea
                    rows={4}
                    className="form-control"
                    placeholder="Key responsibilities, tools operated, safety guidelines followed, notable achievements..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-outline">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : (editingExp ? 'Update Record' : 'Save Experience')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
