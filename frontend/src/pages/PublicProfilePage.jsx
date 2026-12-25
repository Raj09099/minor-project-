import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ShieldCheck, MapPin, Mail, Phone, GraduationCap,
  Calendar, Building, Share2, Bookmark, CheckCircle2,
  FileText, ExternalLink, AlertCircle, ArrowLeft, Check, Sparkles
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import StatusBadge from '../components/StatusBadge';
import GiveWorkModal from '../components/GiveWorkModal';
import { api, getFileUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function PublicProfilePage() {
  const { id } = useParams();
  const { user } = useAuth();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isSaved, setIsSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showGiveWork, setShowGiveWork] = useState(false);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const data = await api.getPublicWorkerProfile(id);
        setProfile(data);
        // If user is employer or customer, check if saved
        if (user && (user.role === 'employer' || user.role === 'customer')) {
          const savedList = await api.getSavedProfiles();
          setIsSaved(savedList.some((s) => s.worker_id === parseInt(id, 10)));
        }
      } catch (err) {
        setError(err.message || 'Worker profile not found.');
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [id, user]);

  const handleShare = () => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleToggleSave = async () => {
    if (!user) {
      alert('Please log in as an Employer or Customer to shortlist this candidate.');
      return;
    }
    if (user.role !== 'employer' && user.role !== 'customer') {
      alert('Shortlist feature is available for Customer and Employer accounts.');
      return;
    }

    try {
      if (isSaved) {
        await api.removeSavedProfile(parseInt(id, 10));
        setIsSaved(false);
      } else {
        await api.saveProfile(parseInt(id, 10));
        setIsSaved(true);
      }
    } catch (err) {
      alert(`Shortlist error: ${err.message}`);
    }
  };

  if (loading) {
    return (
      <div className="app-container">
        <Navbar />
        <div style={{ padding: '4rem', textAlign: 'center', color: '#64748b' }}>
          Loading verified skill profile...
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="app-container">
        <Navbar />
        <div style={{ maxWidth: '600px', margin: '4rem auto', textAlign: 'center', padding: '0 1rem' }}>
          <AlertCircle size={40} color="#dc2626" style={{ margin: '0 auto 1rem' }} />
          <h2 style={{ fontSize: '1.4rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.5rem' }}>
            Profile Not Found
          </h2>
          <p style={{ color: '#64748b', marginBottom: '1.5rem' }}>{error || 'The requested worker profile is unavailable.'}</p>
          <Link to="/workers" className="btn btn-primary">
            Return to Directory
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="app-container">
      <Navbar />

      <main className="main-content" style={{ background: '#f8fafc', padding: '2.5rem 1.5rem' }}>
        <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
          {/* Back link */}
          <div style={{ marginBottom: '1.25rem' }}>
            <Link to="/workers" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', color: '#64748b', fontWeight: 500 }}>
              <ArrowLeft size={15} />
              <span>Back to Directory</span>
            </Link>
          </div>

          {/* Profile Header Card */}
          <div className="card" style={{ padding: '2rem', marginBottom: '1.75rem', position: 'relative' }}>
            {/* Top Right Action Buttons */}
            <div style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setShowGiveWork(true)}
                className="btn btn-primary btn-sm"
                style={{ fontWeight: 700 }}
              >
                <Sparkles size={14} />
                <span>Give Work</span>
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="btn btn-outline btn-sm"
                title="Copy shareable link"
              >
                <Share2 size={14} />
                <span>{copied ? 'Copied Link!' : 'Share'}</span>
              </button>

              {(user?.role === 'employer' || user?.role === 'customer') && (
                <button
                  type="button"
                  onClick={handleToggleSave}
                  className={`btn btn-sm ${isSaved ? 'btn-primary' : 'btn-outline'}`}
                >
                  <Bookmark size={14} fill={isSaved ? 'currentColor' : 'none'} />
                  <span>{isSaved ? 'Shortlisted' : 'Shortlist'}</span>
                </button>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1.5rem', flexWrap: 'wrap' }}>
              {profile.profile_photo && !imgError ? (
                <img
                  src={getFileUrl(profile.profile_photo)}
                  alt={profile.full_name}
                  onError={() => setImgError(true)}
                  style={{ width: '90px', height: '90px', borderRadius: '50%', objectFit: 'cover', border: '3px solid var(--border-color)', boxShadow: 'var(--shadow-md)' }}
                />
              ) : (
                <div
                  style={{
                    width: '90px',
                    height: '90px',
                    borderRadius: '50%',
                    background: 'var(--primary-light)',
                    color: 'var(--primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '2rem',
                    fontWeight: 700,
                    border: '2px solid var(--primary-border)',
                  }}
                >
                  {profile.full_name?.[0] || 'W'}
                </div>
              )}

              <div style={{ flex: 1, minWidth: '260px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '0.25rem' }}>
                  <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a' }}>
                    {profile.full_name}
                  </h1>
                  {profile.verification_status === 'verified' && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', background: '#dcfce7', color: '#15803d', padding: '0.2rem 0.55rem', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: 600, border: '1px solid #bbf7d0' }}>
                      <ShieldCheck size={14} />
                      <span>SkillLedger Verified Professional</span>
                    </span>
                  )}
                  {profile.verification_status === 'pending' && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', background: '#fef3c7', color: '#b45309', padding: '0.2rem 0.55rem', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: 600, border: '1px solid #fde68a' }}>
                      <span>Verification Pending</span>
                    </span>
                  )}
                </div>

                <p style={{ fontSize: '1.05rem', color: '#1e293b', fontWeight: 500, marginBottom: '0.75rem' }}>
                  {profile.headline || 'Certified Trade Specialist'}
                </p>

                <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', fontSize: '0.85rem', color: '#64748b', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <MapPin size={15} color="#94a3b8" />
                    <span>{profile.location || 'Location Not Specified'}</span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--primary)', fontWeight: 600, background: 'var(--primary-light)', padding: '0.2rem 0.5rem', borderRadius: '6px' }}>
                    <span>Rate: {profile.hourly_rate || '₹500 - ₹750 / hr'}</span>
                  </div>

                  {profile.contact_email && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <Mail size={15} color="#94a3b8" />
                      <span>{profile.contact_email}</span>
                    </div>
                  )}

                  {profile.contact_phone && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <Phone size={15} color="#94a3b8" />
                      <span>{profile.contact_phone}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Bio summary */}
            {profile.bio && (
              <div style={{ marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px solid #f1f5f9' }}>
                <h4 style={{ fontSize: '0.85rem', fontWeight: 600, color: '#475569', textTransform: 'uppercase', marginBottom: '0.4rem', letterSpacing: '0.5px' }}>
                  Professional Summary
                </h4>
                <p style={{ fontSize: '0.9rem', color: '#334155', lineHeight: 1.65 }}>
                  {profile.bio}
                </p>
              </div>
            )}

            {/* Education */}
            {profile.education && (
              <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '0.6rem', background: '#f8fafc', padding: '0.75rem 1rem', borderRadius: '6px', fontSize: '0.85rem', color: '#334155' }}>
                <GraduationCap size={18} color="var(--primary)" style={{ flexShrink: 0 }} />
                <span>{profile.education}</span>
              </div>
            )}
          </div>

          {/* Section: Skills & Verification Evidence */}
          <div className="card" style={{ padding: '2rem', marginBottom: '1.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0f172a' }}>
                  Verified Skills & Evidence Ledger
                </h2>
                <p style={{ fontSize: '0.825rem', color: '#64748b' }}>
                  Individual skill verification statuses are derived from reviewed inspection files and certificates.
                </p>
              </div>

              <div style={{ display: 'flex', gap: '0.6rem', fontSize: '0.8rem', color: '#64748b' }}>
                <span style={{ fontWeight: 600, color: '#16a34a' }}>
                  {profile.verified_skills_count} Verified Skills
                </span>
                <span>•</span>
                <span>{profile.total_skills_count} Total Listed</span>
              </div>
            </div>

            {profile.skills?.length === 0 ? (
              <p style={{ color: '#64748b', fontSize: '0.875rem' }}>No skills currently listed on this profile.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {profile.skills.map((skill) => (
                  <div
                    key={skill.id}
                    style={{
                      border: `1px solid ${skill.status === 'verified' ? '#bbf7d0' : '#e2e8f0'}`,
                      background: skill.status === 'verified' ? '#f0fdf4' : '#ffffff',
                      borderRadius: '8px',
                      padding: '1.25rem',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '0.4rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <span style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>
                          {skill.skill_name}
                        </span>
                        <span style={{ fontSize: '0.72rem', color: '#64748b', background: '#f1f5f9', padding: '0.15rem 0.5rem', borderRadius: '4px' }}>
                          {skill.category}
                        </span>
                      </div>
                      <StatusBadge status={skill.status} />
                    </div>

                    {skill.description && (
                      <p style={{ fontSize: '0.85rem', color: '#475569', marginBottom: '0.6rem', lineHeight: 1.5 }}>
                        {skill.description}
                      </p>
                    )}

                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', fontSize: '0.75rem', color: '#64748b', borderTop: '1px solid rgba(0,0,0,0.05)', paddingTop: '0.6rem' }}>
                      <span>Supporting Evidence Files: <strong>{skill.total_evidence_count}</strong></span>
                      {skill.status === 'verified' && (
                        <span style={{ color: '#15803d', fontWeight: 600 }}>
                          ✓ Certified by Authorized Verifier
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section: Work Experience */}
          <div className="card" style={{ padding: '2rem', marginBottom: '1.75rem' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0f172a', marginBottom: '1.25rem' }}>
              Work & Field Experience
            </h2>

            {profile.experiences?.length === 0 ? (
              <p style={{ color: '#64748b', fontSize: '0.875rem' }}>No past experience records documented.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {profile.experiences.map((exp) => (
                  <div key={exp.id} style={{ borderLeft: '3px solid var(--primary)', paddingLeft: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.2rem' }}>
                      <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                        {exp.job_title}
                      </h3>
                      {exp.is_current && (
                        <span style={{ fontSize: '0.7rem', background: '#dcfce7', color: '#15803d', fontWeight: 600, padding: '0.1rem 0.45rem', borderRadius: '4px' }}>
                          Current
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', fontSize: '0.8rem', color: '#64748b', marginBottom: '0.5rem' }}>
                      <span>{exp.organization}</span>
                      <span>•</span>
                      <span>{exp.start_date} — {exp.is_current ? 'Present' : (exp.end_date || 'N/A')}</span>
                    </div>
                    {exp.description && (
                      <p style={{ fontSize: '0.85rem', color: '#334155', lineHeight: 1.55 }}>
                        {exp.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Verification Platform Statement */}
          <div style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '1rem 1.25rem', fontSize: '0.8rem', color: '#475569', lineHeight: 1.5 }}>
            <strong>SKILLLEDGER Platform Notice:</strong> Skill badges reflect independent verification of submitted work evidence by authorized evaluators. SKILLLEDGER facilitates transparent credential auditing; hiring decisions and specific job site performance remain subject to employer evaluation.
          </div>

          {showGiveWork && (
            <GiveWorkModal
              worker={profile}
              isOpen={showGiveWork}
              onClose={() => setShowGiveWork(false)}
            />
          )}
        </div>
      </main>


      <Footer />
    </div>
  );
}
