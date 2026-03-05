import React from 'react';

export default function StatCard({ title, value, subtitle, icon, accent = 'var(--color-primary)', trend, live }) {
  return (
    <div className="card fade-in" style={{ '--card-accent': accent }}>
      {/* Ambient top glow */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 2,
        background: `linear-gradient(90deg, transparent, ${accent}, transparent)`,
        opacity: 0.6,
      }} />

      <div className="flex-between" style={{ marginBottom: 'var(--space-4)' }}>
        <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--color-text-muted)' }}>
          {title}
        </span>
        <div style={{ fontSize: 22, opacity: 0.9 }}>{icon}</div>
      </div>

      <div className="flex-center gap-3" style={{ alignItems: 'flex-end' }}>
        <div className="stat-number">{value ?? '—'}</div>
        {live && <span className="live-dot" />}
      </div>

      <div className="flex-between" style={{ marginTop: 'var(--space-3)' }}>
        <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>{subtitle}</div>
        {trend !== undefined && (
          <div style={{
            fontSize: '0.75rem',
            fontWeight: 700,
            color: trend >= 0 ? 'var(--color-success)' : 'var(--color-danger)',
          }}>
            {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}%
          </div>
        )}
      </div>
    </div>
  );
}
