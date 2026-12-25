import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck, User, Mail, Lock, AlertCircle, CheckCircle } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const roleParam = (searchParams.get('role') || '').toLowerCase();
  const initialRole = ['worker', 'verifier', 'employer', 'customer'].includes(roleParam) ? roleParam : 'worker';

  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    password: '',
    confirm_password: '',
    role: initialRole,
  });
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (formData.password !== formData.confirm_password) {
      setError('Passwords do not match.');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    try {
      const res = await register(formData);
      setSuccessMsg(res.message || 'Registration successful! Redirecting to login...');
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (err) {
      setError(err.message || 'Registration failed. Please check your inputs.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container">
      <Navbar />

      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '3rem 1.5rem', background: '#f8fafc' }}>
        <div className="card" style={{ maxWidth: '480px', width: '100%', padding: '2rem' }}>
          <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
            <div style={{ width: '42px', height: '42px', background: 'var(--primary-light)', borderRadius: '10px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)', marginBottom: '0.75rem' }}>
              <ShieldCheck size={24} />
            </div>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 700, color: '#0f172a' }}>Create SKILLLEDGER Account</h2>
            <p style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '4px' }}>
              Join the transparent skilled trades & ledger network
            </p>
          </div>

          {error && (
            <div className="alert alert-error">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="alert alert-success">
              <CheckCircle size={16} />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  name="full_name"
                  required
                  className="form-control"
                  style={{ paddingLeft: '2.5rem' }}
                  placeholder="e.g. Marcus Vance"
                  value={formData.full_name}
                  onChange={handleChange}
                />
                <User size={16} color="#94a3b8" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Email Address</label>
              <div style={{ position: 'relative' }}>
                <input
                  type="email"
                  name="email"
                  required
                  className="form-control"
                  style={{ paddingLeft: '2.5rem' }}
                  placeholder="name@example.com"
                  value={formData.email}
                  onChange={handleChange}
                />
                <Mail size={16} color="#94a3b8" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
              </div>
            </div>

            {/* Role Selection */}
            <div className="form-group">
              <label className="form-label">Account Role</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
                <label style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '0.65rem 0.5rem', border: `1px solid ${formData.role === 'customer' || formData.role === 'employer' ? 'var(--primary)' : 'var(--border-color)'}`, borderRadius: '8px', background: formData.role === 'customer' || formData.role === 'employer' ? 'var(--primary-light)' : '#ffffff', cursor: 'pointer', textAlign: 'center' }}>
                  <input type="radio" name="role" value="customer" checked={formData.role === 'customer' || formData.role === 'employer'} onChange={handleChange} style={{ display: 'none' }} />
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, color: formData.role === 'customer' || formData.role === 'employer' ? 'var(--primary)' : '#0f172a' }}>Customer</span>
                  <span style={{ fontSize: '0.7rem', color: '#64748b' }}>Give Work & Hire</span>
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '0.65rem 0.5rem', border: `1px solid ${formData.role === 'worker' ? 'var(--primary)' : 'var(--border-color)'}`, borderRadius: '8px', background: formData.role === 'worker' ? 'var(--primary-light)' : '#ffffff', cursor: 'pointer', textAlign: 'center' }}>
                  <input type="radio" name="role" value="worker" checked={formData.role === 'worker'} onChange={handleChange} style={{ display: 'none' }} />
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, color: formData.role === 'worker' ? 'var(--primary)' : '#0f172a' }}>Worker</span>
                  <span style={{ fontSize: '0.7rem', color: '#64748b' }}>Do Work & Submit Proof</span>
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '0.65rem 0.5rem', border: `1px solid ${formData.role === 'verifier' ? '#16a34a' : '#e2e8f0'}`, borderRadius: '8px', background: formData.role === 'verifier' ? '#dcfce7' : '#ffffff', cursor: 'pointer', textAlign: 'center' }}>
                  <input type="radio" name="role" value="verifier" checked={formData.role === 'verifier'} onChange={handleChange} style={{ display: 'none' }} />
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, color: formData.role === 'verifier' ? '#16a34a' : '#0f172a' }}>Verifier</span>
                  <span style={{ fontSize: '0.7rem', color: '#64748b' }}>Verify Profiles</span>
                </label>
              </div>


              {formData.role === 'verifier' && (
                <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: '#92400e', background: '#fef3c7', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid #fde68a' }}>
                  <strong>Approval Required:</strong> New verifier accounts are created in <em>pending approval</em> status and must be approved by an administrator before you can sign in and review evidence.
                </div>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  type="password"
                  name="password"
                  required
                  className="form-control"
                  style={{ paddingLeft: '2.5rem' }}
                  placeholder="Minimum 6 characters"
                  value={formData.password}
                  onChange={handleChange}
                />
                <Lock size={16} color="#94a3b8" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Confirm Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  type="password"
                  name="confirm_password"
                  required
                  className="form-control"
                  style={{ paddingLeft: '2.5rem' }}
                  placeholder="Repeat your password"
                  value={formData.confirm_password}
                  onChange={handleChange}
                />
                <Lock size={16} color="#94a3b8" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', padding: '0.65rem', marginTop: '0.5rem' }}
              disabled={loading}
            >
              {loading ? 'Creating Account...' : 'Complete Registration'}
            </button>
          </form>

          <div style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.85rem', color: '#64748b' }}>
            Already registered?{' '}
            <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>Sign in</Link>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
