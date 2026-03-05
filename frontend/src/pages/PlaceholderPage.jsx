import React from 'react';
import DashboardLayout from '../components/DashboardLayout.jsx';

export default function PlaceholderPage({ title, description }) {
  return (
    <DashboardLayout>
      <div className="flex-between" style={{ marginBottom: 'var(--space-6)' }}>
        <div>
          <h1 style={{ marginBottom: 4 }}>{title}</h1>
          <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
            {description}
          </div>
        </div>
      </div>
      
      <div className="card fade-in" style={{ padding: '60px 40px', textAlign: 'center' }}>
        <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🚧</div>
        <h3 style={{ marginBottom: '0.5rem' }}>Page Under Construction</h3>
        <p style={{ maxWidth: 400, margin: '0 auto', fontSize: '0.9rem' }}>
          The <strong>{title}</strong> page has not been fully implemented in this demo version of the dashboard.
          The core tracking, aggregation backend, and overview pages are fully functional.
        </p>
      </div>
    </DashboardLayout>
  );
}
