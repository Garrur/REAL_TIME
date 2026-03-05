import React, { useEffect, useState } from 'react';
import DashboardLayout from '../components/DashboardLayout.jsx';
import StatCard from '../components/StatCard.jsx';
import { queueApi } from '../api/client.js';
import { useSocketEvent } from '../hooks/hooks.js';
import { useSocket } from '../context/SocketContext.jsx';

export default function SystemHealth() {
  const { socket, connected } = useSocket();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    queueApi.status().then(d => { setStats(d); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  useSocketEvent(socket, 'system:health', (data) => setStats(data));

  return (
    <DashboardLayout>
      <div className="flex-between" style={{ marginBottom: 'var(--space-6)' }}>
        <div>
          <h1 style={{ marginBottom: 4 }}>System Health</h1>
          <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
            Cluster nodes and Background worker processing rates
            {connected && <span style={{ marginLeft: 12, color: 'var(--color-success)', fontWeight: 600 }}>● WS CONNECTED</span>}
          </div>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => queueApi.status().then(setStats)}>↻ Force Sync</button>
      </div>

      <div className="grid grid-3" style={{ marginBottom: 'var(--space-6)' }}>
        <StatCard
          title="Events Pending"
          value={loading ? '…' : (stats?.pending || 0).toLocaleString()}
          subtitle="In memory queue"
          icon="⏳"
          accent="var(--color-warning)"
          live={connected}
        />
        <StatCard
          title="Aggregations Processed"
          value={loading ? '…' : (stats?.processed || 0).toLocaleString()}
          subtitle="Total cycle runs"
          icon="⚙️"
          accent="var(--color-primary)"
        />
        <StatCard
          title="Failed Cycles"
          value={loading ? '…' : (stats?.failed || 0).toLocaleString()}
          subtitle="Deadlettered runs"
          icon="🔴"
          accent={stats?.failed > 0 ? "var(--color-danger)" : "var(--color-success)"}
        />
      </div>

      <div className="grid grid-2">
        <div className="card">
          <div className="chart-title">Worker Node Details</div>
          <div className="metric-list">
            <div className="metric-row">
              <span className="text-secondary">Node Engine</span>
              <span className="badge badge-purple">Node.js {stats?.uptime ? 'Online' : 'Loading'}</span>
            </div>
            <div className="metric-row">
              <span className="text-secondary">Uptime</span>
              <span className="text-mono" style={{ color: 'var(--color-text-primary)' }}>
                {stats?.uptime ? `${Math.floor(stats.uptime / 3600)}h ${Math.floor((stats.uptime % 3600) / 60)}m` : '—'}
              </span>
            </div>
            <div className="metric-row">
              <span className="text-secondary">Heap Memory</span>
              <span className="text-mono" style={{ color: 'var(--color-text-primary)' }}>
                {stats?.memoryMB ? `${stats.memoryMB} MB` : '—'}
              </span>
            </div>
            <div className="metric-row">
              <span className="text-secondary">Last Cycle Run</span>
              <span className="text-mono" style={{ color: 'var(--color-text-primary)', fontSize: '0.8rem' }}>
                {stats?.lastRun ? new Date(stats.lastRun).toLocaleTimeString() : 'Waiting for cron...'}
              </span>
            </div>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
          <div className="chart-title flex-between">
            <span>Cache Layer</span>
            <span className="badge badge-success">Online</span>
          </div>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
             <div style={{ textAlign: 'center' }}>
               <div style={{ fontSize: '3rem', marginBottom: '1rem', color: 'var(--color-danger)' }}>Upstash</div>
               <div style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>Redis (REST API) connected</div>
               <div style={{ marginTop: '0.5rem', color: 'var(--color-text-secondary)', fontSize: '0.8rem' }}>Handling Auth Rate Limiting</div>
             </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
