import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useNavigate, NavLink } from 'react-router-dom';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview',   icon: '📊' },
  { to: '/events',    label: 'Events',     icon: '⚡' },
  { to: '/metrics',   label: 'Metrics',    icon: '📈' },
  { to: '/tenants',   label: 'Tenants',    icon: '🏢' },
  { to: '/api-keys',  label: 'API Keys',   icon: '🔑' },
  { to: '/system',    label: 'System',     icon: '🛡️' },
];

export default function DashboardLayout({ children }) {
  const { user, logout, hasRole } = useAuth();
  const navigate  = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => { logout(); navigate('/login'); };

  const filteredNav = NAV_ITEMS.filter(item => {
    if (item.to === '/tenants' || item.to === '/api-keys' || item.to === '/system') {
      return hasRole('SUPER_ADMIN', 'ADMIN');
    }
    return true;
  });

  return (
    <div className="layout">
      {/* Mobile overlay */}
      <div className={`sidebar-overlay ${mobileOpen ? 'active' : ''}`} onClick={() => setMobileOpen(false)} />

      {/* Sidebar */}
      <aside className={`sidebar ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">⚡</div>
          <div className="sidebar-logo-text">Pulse<span>Analytics</span></div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-label">Navigation</div>
          {filteredNav.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/dashboard'}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              onClick={() => setMobileOpen(false)}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginBottom: '0.5rem' }}>
            Signed in as
          </div>
          <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: '0.75rem' }} className="truncate">
            {user?.email}
          </div>
          <span className="badge badge-info" style={{ marginBottom: '0.75rem' }}>{user?.role}</span>
          <div>
            <button className="btn btn-ghost btn-sm" onClick={handleLogout} style={{ width: '100%', justifyContent: 'center' }}>
              ↩ Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="main-content">
        <header className="topbar">
          <div className="flex-center gap-3">
            <button className="hamburger" onClick={() => setMobileOpen(o => !o)}>☰</button>
            <div>
              <div style={{ fontSize: '0.95rem', fontWeight: 700 }}>Real-Time Analytics</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Production Dashboard</div>
            </div>
          </div>
          <div className="flex-center gap-3">
            <div className="flex-center gap-2" style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
              <span className="live-dot" />
              Live
            </div>
            <div style={{ width: 1, height: 24, background: 'var(--color-border)' }} />
            <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
              {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
            </div>
          </div>
        </header>

        <main className="page">
          {children}
        </main>
      </div>
    </div>
  );
}
