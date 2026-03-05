import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useNavigate, Link } from 'react-router-dom';

export default function Login() {
  const { login }    = useAuth();
  const navigate     = useNavigate();
  const [form, setForm]   = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      await login(form.email, form.password);
      navigate('/dashboard');
    } catch (err) {
      setError(err?.response?.data?.error || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      {/* Background orbs */}
      <div className="auth-bg-orb" style={{ width: 500, height: 500, top: -150, left: -100, background: 'radial-gradient(circle, rgba(59,130,246,0.12) 0%, transparent 70%)' }} />
      <div className="auth-bg-orb" style={{ width: 400, height: 400, bottom: -100, right: -80, background: 'radial-gradient(circle, rgba(139,92,246,0.10) 0%, transparent 70%)' }} />

      <div className="auth-card">
        {/* Logo */}
        <div className="flex-center gap-3" style={{ marginBottom: '2rem' }}>
          <div className="sidebar-logo-icon">⚡</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.2rem', letterSpacing: '-0.02em' }}>
              Pulse<span style={{ color: 'var(--color-primary)' }}>Analytics</span>
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Real-Time Dashboard</div>
          </div>
        </div>

        <h2 style={{ marginBottom: '0.25rem' }}>Welcome back</h2>
        <p style={{ marginBottom: '2rem', fontSize: '0.9rem' }}>Sign in to your analytics dashboard</p>

        {error && (
          <div className="alert-banner error" style={{ marginBottom: '1.25rem', fontSize: '0.82rem' }}>
            <span>⚠️</span> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex-col gap-4">
          <div className="form-group">
            <label className="form-label">Email</label>
            <input
              className="input"
              type="email"
              placeholder="admin@analytics.dev"
              value={form.email}
              onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
              required
              autoComplete="email"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              className="input"
              type="password"
              placeholder="••••••••••"
              value={form.password}
              onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
              required
              autoComplete="current-password"
            />
          </div>
          <button className="btn btn-primary" type="submit" disabled={loading} style={{ width: '100%', justifyContent: 'center', padding: '12px', marginTop: '0.5rem' }}>
            {loading ? <span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> : '→ Sign In'}
          </button>
        </form>

        {/* Demo credentials hint */}
        <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'var(--color-bg-elevated)', borderRadius: 'var(--radius-md)', fontSize: '0.78rem', color: 'var(--color-text-muted)', border: '1px solid var(--color-border)' }}>
          <div style={{ fontWeight: 700, marginBottom: '0.5rem', color: 'var(--color-text-secondary)' }}>Demo Credentials</div>
          <div>Admin: <span className="text-mono" style={{ color: 'var(--color-primary)' }}>admin@analytics.dev</span></div>
          <div>Password: <span className="text-mono" style={{ color: 'var(--color-primary)' }}>Admin@123456</span></div>
        </div>

        {/* Sign up link */}
        <div style={{ marginTop: '1.25rem', textAlign: 'center', fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
          Don&apos;t have an account?{' '}
          <Link to="/register" style={{ color: 'var(--color-primary)', fontWeight: 600 }}>Create one →</Link>
        </div>
      </div>
    </div>
  );
}
