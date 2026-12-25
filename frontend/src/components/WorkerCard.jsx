import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin, Briefcase, ShieldCheck, Bookmark, ExternalLink,
  Check, Phone, Mail, Navigation, Star, Clock, Sparkles
} from 'lucide-react';
import StatusBadge from './StatusBadge';
import GiveWorkModal from './GiveWorkModal';
import { getFileUrl } from '../services/api';

export default function WorkerCard({ worker, onToggleSave = null, isSaved = false }) {
  const [showContact, setShowContact] = useState(false);
  const [showGiveWork, setShowGiveWork] = useState(false);
  const [imgError, setImgError] = useState(false);

  const getInitials = (name) => {
    if (!name) return 'W';
    return name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase();
  };

  const isPlumber = worker.headline?.toLowerCase().includes('plumb') ||
    worker.skills?.some(s => s.category?.toLowerCase().includes('plumb') || s.skill_name?.toLowerCase().includes('plumb'));

  const isElectrician = worker.headline?.toLowerCase().includes('electr') ||
    worker.skills?.some(s => s.category?.toLowerCase().includes('electr') || s.skill_name?.toLowerCase().includes('electr'));

  const isCarpenter = worker.headline?.toLowerCase().includes('carpent') ||
    worker.skills?.some(s => s.category?.toLowerCase().includes('carpent'));

  const isHVAC = worker.headline?.toLowerCase().includes('hvac') || worker.headline?.toLowerCase().includes('ac ') ||
    worker.skills?.some(s => s.category?.toLowerCase().includes('hvac') || s.skill_name?.toLowerCase().includes('ac'));

  return (
    <div className="card card-worker">
      <div>
        {/* Top Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1rem', gap: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            {worker.profile_photo && !imgError ? (
              <img
                src={getFileUrl(worker.profile_photo)}
                alt={worker.full_name}
                onError={() => setImgError(true)}
                style={{ width: '52px', height: '52px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--border-color)', boxShadow: '0 2px 6px rgba(0,0,0,0.06)' }}
              />
            ) : (
              <div
                style={{
                  width: '52px',
                  height: '52px',
                  borderRadius: '50%',
                  background: 'var(--primary-light)',
                  color: 'var(--primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: '1.1rem',
                  border: '1.5px solid var(--primary-border)',
                  boxShadow: '0 2px 6px rgba(79, 70, 229, 0.12)'
                }}
              >
                {getInitials(worker.full_name)}
              </div>
            )}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <h4 style={{ fontSize: '1.08rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                  {worker.full_name}
                </h4>
                {/* Trade Indicator Tag */}
                {isPlumber && (
                  <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#0369a1', background: '#e0f2fe', padding: '0.15rem 0.45rem', borderRadius: '4px' }}>
                    🔧 Plumber
                  </span>
                )}
                {isElectrician && (
                  <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#b45309', background: '#fef3c7', padding: '0.15rem 0.45rem', borderRadius: '4px' }}>
                    ⚡ Electrician
                  </span>
                )}
                {isCarpenter && (
                  <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#92400e', background: '#fef3c7', padding: '0.15rem 0.45rem', borderRadius: '4px' }}>
                    🪚 Carpenter
                  </span>
                )}
                {isHVAC && (
                  <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#0f766e', background: '#ccfbf1', padding: '0.15rem 0.45rem', borderRadius: '4px' }}>
                    ❄️ HVAC/AC
                  </span>
                )}
              </div>

              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '3px' }}>
                <MapPin size={13} color="var(--primary)" />
                <span>{worker.location || 'Not specified'}</span>
              </div>
            </div>
          </div>

          {/* Shortlist bookmark button */}
          {onToggleSave && (
            <button
              type="button"
              onClick={() => onToggleSave(worker.id)}
              className="btn btn-outline btn-sm"
              style={{
                padding: '0.45rem',
                borderRadius: '50%',
                color: isSaved || worker.is_saved ? 'var(--primary)' : '#94a3b8',
                borderColor: isSaved || worker.is_saved ? 'var(--primary-border)' : 'var(--border-color)',
                background: isSaved || worker.is_saved ? 'var(--primary-light)' : '#ffffff',
                flexShrink: 0
              }}
              title={isSaved || worker.is_saved ? 'Saved' : 'Save worker'}
            >
              <Bookmark size={16} fill={isSaved || worker.is_saved ? 'currentColor' : 'none'} />
            </button>
          )}
        </div>

        {/* Proximity / Distance & Rate Bar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
          {worker.distance_km != null ? (
            <span className="distance-badge">
              <Navigation size={12} />
              <span>{worker.distance_km} km away</span>
            </span>
          ) : (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.75rem', color: '#16a34a', fontWeight: 600 }}>
              <span className="availability-dot"></span>
              <span>Available</span>
            </span>
          )}

          <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
            <span className="hourly-badge">
              <Clock size={11} color="var(--primary)" />
              <span>{worker.hourly_rate || '₹500 - ₹750 / hr'}</span>
            </span>
          </div>
        </div>

        {/* Headline */}
        <p style={{ fontSize: '0.88rem', fontWeight: 600, color: '#1e293b', marginBottom: '0.5rem', lineHeight: 1.4 }}>
          {worker.headline || 'Trade Worker'}
        </p>

        {/* Bio preview if available */}
        {worker.bio_preview && (
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '0.75rem', lineHeight: 1.5 }}>
            {worker.bio_preview}
          </p>
        )}

        {/* Verified skills badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.75rem', fontSize: '0.8rem', fontWeight: 600, color: worker.verified_skills_count > 0 ? 'var(--verified-green)' : 'var(--text-muted)' }}>
          <ShieldCheck size={15} />
          <span>{worker.verified_skills_count} verified {worker.verified_skills_count === 1 ? 'skill' : 'skills'} ({worker.total_skills} total)</span>
        </div>

        {/* Skills Chips */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '1.25rem' }}>
          {worker.skills?.slice(0, 4).map((s, idx) => {
            const isVerified = s.status === 'verified';
            return (
              <span
                key={s.id || idx}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  fontSize: '0.75rem',
                  padding: '0.22rem 0.6rem',
                  borderRadius: '9999px',
                  background: isVerified ? 'var(--verified-bg)' : '#f1f5f9',
                  color: isVerified ? 'var(--verified-green)' : '#475569',
                  border: `1px solid ${isVerified ? 'var(--verified-border)' : 'var(--border-color)'}`,
                  fontWeight: isVerified ? 700 : 500,
                }}
              >
                {isVerified && <Check size={11} strokeWidth={3} />}
                <span>{s.skill_name}</span>
              </span>
            );
          })}
          {worker.skills?.length > 4 && (
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', alignSelf: 'center', fontWeight: 500 }}>
              +{worker.skills.length - 4} more
            </span>
          )}
        </div>

        {/* Contact Reveal Drawer */}
        {showContact && (
          <div style={{ background: '#f8fafc', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '0.65rem 0.75rem', marginBottom: '0.85rem' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--primary)', marginBottom: '0.35rem' }}>
              Contact
            </div>
            {worker.contact_phone ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', marginBottom: '0.3rem' }}>
                <Phone size={13} color="var(--primary)" />
                <a href={`tel:${worker.contact_phone}`} style={{ color: 'var(--text-main)', fontWeight: 600 }}>
                  {worker.contact_phone}
                </a>
              </div>
            ) : null}
            {worker.contact_email ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem' }}>
                <Mail size={13} color="var(--primary)" />
                <a href={`mailto:${worker.contact_email}`} style={{ color: 'var(--text-main)', fontWeight: 600 }}>
                  {worker.contact_email}
                </a>
              </div>
            ) : null}
          </div>
        )}
      </div>

      {/* Footer CTA */}
      <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: '0.4rem' }}>
          <button
            type="button"
            onClick={() => setShowContact(!showContact)}
            className="btn btn-outline btn-sm"
            style={{ fontSize: '0.75rem', padding: '0.35rem 0.6rem', color: showContact ? 'var(--primary)' : 'var(--text-main)', borderColor: showContact ? 'var(--primary-border)' : 'var(--border-color)' }}
          >
            <Phone size={12} />
            <span>{showContact ? 'Hide' : 'Call'}</span>
          </button>

          <Link to={`/profile/${worker.id}`} className="btn btn-outline btn-sm" style={{ fontWeight: 600, fontSize: '0.75rem', padding: '0.35rem 0.6rem' }}>
            <span>Profile</span>
            <ExternalLink size={12} />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setShowGiveWork(true)}
          className="btn btn-primary btn-sm"
          style={{ fontWeight: 700, fontSize: '0.78rem', padding: '0.4rem 0.75rem' }}
        >
          <Sparkles size={13} />
          <span>Give Work</span>
        </button>
      </div>

      {showGiveWork && (
        <GiveWorkModal
          worker={worker}
          isOpen={showGiveWork}
          onClose={() => setShowGiveWork(false)}
        />
      )}
    </div>
  );
}

