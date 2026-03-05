import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { apiClient } from '../api/client.js';
import { tenantsApi } from '../api/client.js';

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '', confirm: '', tenantId: '' });
  const [tenants, setTenants] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    // Use public endpoint — no auth token required on register page
    apiClient.get('/tenants/public').then(r => setTenants(r.data.data || [])).catch(() => {});
  }, []);

  const validate = () => {
    if (!form.email.includes('@')) return 'Please enter a valid email.';
    if (form.password.length < 8) return 'Password must be at least 8 characters.';
    if (form.password !== form.confirm) return 'Passwords do not match.';
    if (!form.tenantId) return 'Please select your organisation.';
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const err = validate();
    if (err) { setError(err); return; }
    setError(''); setLoading(true);
    try {
      await apiClient.post('/auth/register', {
        email: form.email,
        password: form.password,
        tenantId: form.tenantId,
        role: 'VIEWER', // new sign-ups start as VIEWER
      });
      setDone(true);
    } catch (err) {
      setError(err?.response?.data?.error || 'Registration failed. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const set = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }));

  // ── Password strength ──────────────────────────────────────────────────────
  const strength = (() => {
    const p = form.password;
    let s = 0;
    if (p.length >= 8) s++;
    if (/[A-Z]/.test(p)) s++;
    if (/[0-9]/.test(p)) s++;
    if (/[^a-zA-Z0-9]/.test(p)) s++;
    return s;
  })();
  const strengthLabel = ['', 'Weak', 'Fair', 'Good', 'Strong'][strength];
  const strengthColor = ['', '#ef4444', '#f59e0b', '#22c55e', '#6366f1'][strength];

  return (
    <div className="auth-page">
      {/* Background orbs */}
      <div className="auth-bg-orb" style={{ width: 500, height: 500, top: -150, right: -100, background: 'radial-gradient(circle, rgba(99,102,241,0.12) 0%, transparent 70%)' }} />
      <div className="auth-bg-orb" style={{ width: 400, height: 400, bottom: -100, left: -80, background: 'radial-gradient(circle, rgba(6,182,212,0.08) 0%, transparent 70%)' }} />

      <div className="auth-card" style={{ maxWidth: 460 }}>
        {/* Logo */}
        <div className="flex-center gap-3" style={{ marginBottom: '1.75rem' }}>
          <div className="sidebar-logo-icon">⚡</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.2rem', letterSpacing: '-0.02em' }}>
              Pulse<span style={{ color: 'var(--color-primary)' }}>Analytics</span>
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Real-Time Dashboard</div>
          </div>
        </div>

        {done ? (
          // ── Success state ─────────────────────────────────────────────────
          <div style={{ textAlign: 'center', padding: 'var(--space-4) 0' }}>
            <div style={{ fontSize: '3rem', marginBottom: 'var(--space-4)' }}>🎉</div>
            <h2 style={{ marginBottom: 'var(--space-2)' }}>Account Created!</h2>
            <p style={{ color: 'var(--color-text-muted)', marginBottom: 'var(--space-6)', fontSize: '0.9rem' }}>
              Your account has been created with the <strong>Viewer</strong> role. An admin can upgrade your permissions anytime.
            </p>
            <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: 12 }} onClick={() => navigate('/login')}>
              → Sign In Now
            </button>
          </div>
        ) : (
          // ── Form ──────────────────────────────────────────────────────────
          <>
            <h2 style={{ marginBottom: '0.25rem' }}>Create an account</h2>
            <p style={{ marginBottom: '1.5rem', fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>
              Join PulseAnalytics and start tracking events in real time.
            </p>

            {error && (
              <div className="alert-banner error" style={{ marginBottom: '1.25rem', fontSize: '0.82rem' }}>
                <span>⚠️</span> {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex-col gap-4">
              {/* Organisation */}
              <div className="form-group">
                <label className="form-label">Organisation</label>
                <select className="input" value={form.tenantId} onChange={set('tenantId')} required>
                  <option value="">— Select your organisation —</option>
                  {tenants.map(t => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
                {tenants.length === 0 && (
                  <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginTop: 4 }}>
                    No organisations found — ask an admin to create one first.
                  </div>
                )}
              </div>

              {/* Email */}
              <div className="form-group">
                <label className="form-label">Email</label>
                <input
                  className="input"
                  type="email"
                  placeholder="you@company.com"
                  value={form.email}
                  onChange={set('email')}
                  required
                  autoComplete="email"
                />
              </div>

              {/* Password */}
              <div className="form-group">
                <label className="form-label">Password</label>
                <input
                  className="input"
                  type="password"
                  placeholder="Min. 8 characters"
                  value={form.password}
                  onChange={set('password')}
                  required
                  autoComplete="new-password"
                />
                {form.password.length > 0 && (
                  <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div style={{ display: 'flex', gap: 4 }}>
                      {[1,2,3,4].map(i => (
                        <div key={i} style={{
                          flex: 1, height: 4, borderRadius: 99,
                          background: i <= strength ? strengthColor : 'var(--color-border)',
                          transition: 'background 0.3s'
                        }} />
                      ))}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: strengthColor, fontWeight: 600 }}>{strengthLabel}</div>
                  </div>
                )}
              </div>

              {/* Confirm Password */}
              <div className="form-group">
                <label className="form-label">Confirm Password</label>
                <input
                  className="input"
                  type="password"
                  placeholder="Repeat your password"
                  value={form.confirm}
                  onChange={set('confirm')}
                  required
                  autoComplete="new-password"
                  style={{ borderColor: form.confirm && form.confirm !== form.password ? 'var(--color-danger)' : '' }}
                />
                {form.confirm && form.confirm !== form.password && (
                  <div style={{ fontSize: '0.72rem', color: 'var(--color-danger)', marginTop: 4 }}>Passwords don't match</div>
                )}
              </div>

              <button
                className="btn btn-primary"
                type="submit"
                disabled={loading}
                style={{ width: '100%', justifyContent: 'center', padding: '12px', marginTop: '0.25rem' }}
              >
                {loading ? <span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> : '🚀 Create Account'}
              </button>
            </form>

            <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
              Already have an account?{' '}
              <Link to="/login" style={{ color: 'var(--color-primary)', fontWeight: 600 }}>Sign In</Link>
            </div>

            <div style={{ marginTop: '1rem', padding: '0.75rem 1rem', background: 'var(--color-bg-elevated)', borderRadius: 'var(--radius-md)', fontSize: '0.75rem', color: 'var(--color-text-muted)', border: '1px solid var(--color-border)' }}>
              ℹ️ New accounts start with <strong>Viewer</strong> role. Contact an administrator to request elevated access.
            </div>
          </>
        )}
      </div>
    </div>
  );
}
