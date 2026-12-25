import React, { useState, useEffect } from 'react';
import { Award, Plus, Edit2, Trash2, ShieldCheck, AlertCircle, CheckCircle, Info, X } from 'lucide-react';
import { api } from '../services/api';
import StatusBadge from '../components/StatusBadge';

const CATEGORIES = [
  'Electrical Work',
  'Plumbing',
  'Carpentry',
  'HVAC & Cooling',
  'Mechanical Repair',
  'Welding',
  'Painting & Finishing',
  'Computer Skills',
  'Other Skills',
];

export default function WorkerSkills() {
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState(null);
  const [formData, setFormData] = useState({
    skill_name: '',
    category: 'Electrical Work',
    description: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchSkills = async () => {
    try {
      const data = await api.getSkills();
      setSkills(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSkills();
  }, []);

  const openAddModal = () => {
    setEditingSkill(null);
    setFormData({ skill_name: '', category: 'Electrical Work', description: '' });
    setIsModalOpen(true);
    setError('');
  };

  const openEditModal = (skill) => {
    setEditingSkill(skill);
    setFormData({
      skill_name: skill.skill_name,
      category: skill.category,
      description: skill.description || '',
    });
    setIsModalOpen(true);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.skill_name.trim()) {
      setError('Skill name is required.');
      return;
    }
    setSubmitting(true);
    try {
      if (editingSkill) {
        await api.updateSkill(editingSkill.id, formData);
        setSuccess('Skill updated successfully.');
      } else {
        await api.createSkill(formData);
        setSuccess('New skill added. Upload evidence to initiate verification.');
      }
      setIsModalOpen(false);
      fetchSkills();
    } catch (err) {
      setError(err.message || 'Operation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to remove the skill "${name}"? All associated evidence will also be deleted.`)) {
      return;
    }
    try {
      await api.deleteSkill(id);
      setSuccess(`Skill "${name}" deleted.`);
      fetchSkills();
    } catch (err) {
      setError(err.message || 'Failed to delete skill.');
    }
  };

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a' }}>My Skills & Trades</h1>
          <p style={{ fontSize: '0.9rem', color: '#64748b', marginTop: '4px' }}>
            List your technical competencies and track verified status backed by evidence.
          </p>
        </div>
        <button type="button" onClick={openAddModal} className="btn btn-primary">
          <Plus size={16} />
          <span>Add New Skill</span>
        </button>
      </div>

      {/* Verification Rule Notice */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '8px', padding: '0.85rem 1rem', marginBottom: '1.5rem', fontSize: '0.85rem', color: '#1e40af' }}>
        <Info size={18} style={{ flexShrink: 0 }} />
        <div>
          <strong>Verification Standard:</strong> Simply listing a skill does not mark it as verified. A skill receives the <strong>Verified</strong> badge only after you upload concrete work evidence that is authenticated by an authorized verifier.
        </div>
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
        <div style={{ color: '#64748b' }}>Loading skills...</div>
      ) : skills.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
          <Award size={36} color="#94a3b8" style={{ margin: '0 auto 1rem' }} />
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.5rem' }}>No Skills Listed Yet</h3>
          <p style={{ fontSize: '0.875rem', color: '#64748b', maxWidth: '400px', margin: '0 auto 1.5rem' }}>
            Begin by adding your core skills. You can subsequently upload licenses, test reports, or photos as evidence.
          </p>
          <button type="button" onClick={openAddModal} className="btn btn-primary">
            <Plus size={16} />
            <span>Add Your First Skill</span>
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.25rem' }}>
          {skills.map((skill) => (
            <div key={skill.id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--primary)', background: 'var(--primary-light)', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>
                    {skill.category}
                  </span>
                  <StatusBadge status={skill.status} />
                </div>

                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.4rem' }}>
                  {skill.skill_name}
                </h3>

                <p style={{ fontSize: '0.825rem', color: '#64748b', lineHeight: 1.5, marginBottom: '1rem' }}>
                  {skill.description || 'No detailed description provided.'}
                </p>
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.75rem', color: '#64748b', borderTop: '1px solid #f1f5f9', paddingTop: '0.75rem', marginBottom: '0.75rem' }}>
                  <span>Evidence Files: <strong>{skill.total_evidence_count}</strong></span>
                  <span>Verified Submissions: <strong>{skill.verified_evidence_count}</strong></span>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={() => openEditModal(skill)}
                    className="btn btn-outline btn-sm"
                    title="Edit skill"
                  >
                    <Edit2 size={13} />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(skill.id, skill.skill_name)}
                    className="btn btn-danger btn-sm"
                    title="Delete skill"
                  >
                    <Trash2 size={13} />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal: Add or Edit Skill */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' }}>
                {editingSkill ? 'Edit Skill Record' : 'Add New Skill'}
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
                  <label className="form-label">Skill Name *</label>
                  <input
                    type="text"
                    required
                    className="form-control"
                    placeholder="e.g. Commercial Conduit Wiring or TIG Pipe Welding"
                    value={formData.skill_name}
                    onChange={(e) => setFormData({ ...formData, skill_name: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Skill Category *</label>
                  <select
                    className="form-control"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Description & Scope</label>
                  <textarea
                    rows={3}
                    className="form-control"
                    placeholder="Provide details about your practical experience, tools, standards used..."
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
                  {submitting ? 'Saving...' : (editingSkill ? 'Update Skill' : 'Add Skill')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
