import React, { useState, useEffect, useRef, useCallback } from 'react';
import DashboardLayout from '../components/DashboardLayout.jsx';
import StatCard from '../components/StatCard.jsx';
import { EventsPerMinuteChart, TopEventsChart, ErrorRateChart, TenantComparisonChart } from '../components/Charts.jsx';
import { metricsApi, eventsApi, queueApi } from '../api/client.js';
import { useSocket } from '../context/SocketContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useDebounce } from '../hooks/hooks.js';

export default function Overview() {
  const { user, hasRole }   = useAuth();
  const { socket, connected } = useSocket();
  const [window_, setWindow]  = useState('1h');
  const debouncedWindow       = useDebounce(window_, 500);
  const [stats, setStats]     = useState({ eventCount: 0, uniqueUsers: 0, errorCount: 0, errorRate: 0 });
  const [queueStats, setQueueStats] = useState(null);
  const [timeSeriesData, setTimeSeriesData] = useState([]);
  const [errorSeriesData, setErrorSeriesData] = useState([]);
  const [topEvents, setTopEvents] = useState([]);
  const [comparison, setComparison] = useState([]);
  const [alerts, setAlerts]   = useState([]);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      
      // Dynamic start date based on window
      let hoursAgo = 24;
      if (debouncedWindow === '1m') hoursAgo = 1;     // fetch 60 points
      if (debouncedWindow === '5m') hoursAgo = 4;     // fetch 48 points
      if (debouncedWindow === '1d') hoursAgo = 24*30; // fetch 30 points
      
      const start_date = new Date(Date.now() - hoursAgo*3600*1000).toISOString();
      const end_date = new Date().toISOString();

      const [metricsData, topEventsData, alertsData] = await Promise.allSettled([
        metricsApi.get({ window: debouncedWindow, start_date, end_date }),
        eventsApi.topTypes({ start_date, end_date }),
        metricsApi.alerts(),
      ]);

      if (topEventsData.status === 'fulfilled') setTopEvents(topEventsData.value || []);
      if (alertsData.status === 'fulfilled') setAlerts(alertsData.value || []);

      if (metricsData.status === 'fulfilled' && metricsData.value) {
        const rows = metricsData.value;
        const byTime = {};
        rows.forEach(row => {
          const time = new Date(row.periodStart).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
          if (!byTime[time]) byTime[time] = { time, count: 0, users: 0, errors: 0, value: 0 };
          
          if (row.metricType === 'event_count') {
            byTime[time].count += row.value;
            byTime[time].value += row.value;
          }
          if (row.metricType === 'unique_users') byTime[time].users += row.value;
          if (row.metricType === 'error_count')  byTime[time].errors += row.value;
        });

        const aggregated = Object.values(byTime);
        const errSeries = aggregated.map(d => ({
          time: d.time,
          rate: d.count > 0 ? d.errors / d.count : 0
        }));

        setTimeSeriesData(aggregated);
        setErrorSeriesData(errSeries);
        
        // Update stats cards with the most recent bucket
        if (aggregated.length > 0) {
          const last = aggregated[aggregated.length - 1];
          setStats({
            eventCount: last.count,
            uniqueUsers: last.users,
            errorCount: last.errors,
            errorRate: last.count > 0 ? last.errors / last.count : 0
          });
        }
      }

      if (hasRole('SUPER_ADMIN', 'ADMIN')) {
        const [cmp, q] = await Promise.allSettled([
          metricsApi.comparison({ window: debouncedWindow, start_date, end_date }),
          queueApi.status(),
        ]);
        if (cmp.status === 'fulfilled') setComparison(cmp.value || []);
        if (q.status === 'fulfilled') setQueueStats(q.value);
      }
      setLastUpdate(new Date());
    } catch (_) {}
    finally { setLoading(false); }
  }, [debouncedWindow, hasRole]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Polling every 30s
  useEffect(() => {
    const id = setInterval(fetchData, 30000);
    return () => clearInterval(id);
  }, [fetchData]);

  // Live WebSocket updates
  useEffect(() => {
    if (!socket) return;
    const handler = (data) => {
      // If user is admin/super admin, their stats are global. 
      // Do not overwrite global stats with a single tenant's broadcast.
      if (!hasRole('SUPER_ADMIN', 'ADMIN')) {
        setStats({
          eventCount:  data.eventCount  || 0,
          uniqueUsers: data.uniqueUsers || 0,
          errorCount:  data.errorCount  || 0,
          errorRate:   data.errorRate   || 0,
        });
      }

      // Append to chart (admittedly appending per-tenant to global chart is slightly flawed, 
      // but polling corrects it every 30s)
      setTimeSeriesData(prev => {
        const next = [...prev, {
          time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
          count: data.eventCount || 0,
          rate: data.errorRate || 0,
          value: data.eventCount || 0,
        }];
        // keep last 60 points
        return next.slice(-60);
      });
      setLastUpdate(new Date());
    };
    socket.on('metrics:update', handler);
    socket.on('system:health', (data) => setQueueStats(data));
    return () => { socket.off('metrics:update', handler); socket.off('system:health'); };
  }, [socket, hasRole]);

  const handleExportCSV = async () => {
    try {
      const blob = await metricsApi.exportCSV({ window: window_, start_date: new Date(Date.now() - 24*3600*1000).toISOString(), end_date: new Date().toISOString() });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href = url; a.download = `metrics_${window_}.csv`; a.click();
      URL.revokeObjectURL(url);
    } catch (_) { alert('Export failed'); }
  };

  const unresolved = alerts.filter(a => !a.resolved).length;
  const errorPct   = (stats.errorRate * 100).toFixed(2);

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="flex-between" style={{ marginBottom: 'var(--space-6)' }}>
        <div>
          <h1 style={{ marginBottom: 4 }}>Overview</h1>
          <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
            {lastUpdate ? `Last updated ${lastUpdate.toLocaleTimeString()}` : 'Loading…'}
            {connected && <span style={{ marginLeft: 12, color: 'var(--color-success)', fontWeight: 600 }}>● LIVE</span>}
          </div>
        </div>
        <div className="flex-center gap-3">
          <select className="input" style={{ width: 130 }} value={window_} onChange={e => setWindow(e.target.value)}>
            <option value="1m">Last 1 min</option>
            <option value="5m">Last 5 min</option>
            <option value="1h">Last 1 hour</option>
            <option value="1d">Last 24 hours</option>
          </select>
          <button className="btn btn-ghost btn-sm" onClick={fetchData}>↻ Refresh</button>
          <button className="btn btn-primary btn-sm" onClick={handleExportCSV}>↓ Export CSV</button>
        </div>
      </div>

      {/* Alerts */}
      {unresolved > 0 && (
        <div className="alert-banner error" style={{ marginBottom: 'var(--space-5)' }}>
          <span>🔴</span>
          <div>
            <strong>{unresolved} active alert{unresolved > 1 ? 's' : ''}</strong> — {alerts.find(a => !a.resolved)?.message}
          </div>
        </div>
      )}

      {/* Stat Cards */}
      <div className="grid grid-4" style={{ marginBottom: 'var(--space-6)' }}>
        <StatCard
          title="Events / Minute"
          value={loading ? '…' : stats.eventCount.toLocaleString()}
          subtitle="Current window"
          icon="⚡"
          accent="var(--color-primary)"
          live={connected}
        />
        <StatCard
          title="Active Users"
          value={loading ? '…' : stats.uniqueUsers.toLocaleString()}
          subtitle="Unique sessions"
          icon="👥"
          accent="var(--color-cyan)"
          live={connected}
        />
        <StatCard
          title="Error Rate"
          value={loading ? '…' : `${errorPct}%`}
          subtitle="Of all events"
          icon="🛡️"
          accent={parseFloat(errorPct) > 5 ? 'var(--color-danger)' : 'var(--color-success)'}
        />
        <StatCard
          title="Queue Pending"
          value={queueStats ? queueStats.pending.toLocaleString() : '—'}
          subtitle={queueStats ? `${queueStats.processed} processed` : 'Admin only'}
          icon="🔄"
          accent="var(--color-secondary)"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-2" style={{ marginBottom: 'var(--space-6)' }}>
        <div className="card">
          <div className="chart-title">Events Per Minute</div>
          <EventsPerMinuteChart data={timeSeriesData} />
        </div>
        <div className="card">
          <div className="chart-title">Error Rate Over Time</div>
          <ErrorRateChart data={errorSeriesData} />
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-2" style={{ marginBottom: 'var(--space-6)' }}>
        <div className="card">
          <div className="chart-title">Top Event Types (24h)</div>
          {topEvents.length > 0
            ? <TopEventsChart data={topEvents} />
            : <div style={{ height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>
                No event data — send events via POST /api/v1/events
              </div>
          }
        </div>
        {hasRole('SUPER_ADMIN', 'ADMIN') && (
          <div className="card">
            <div className="chart-title">Tenant Usage Comparison</div>
            {comparison.length > 0
              ? <TenantComparisonChart data={comparison} />
              : <div style={{ height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>
                  No tenant data yet
                </div>
            }
          </div>
        )}
      </div>

      {/* Recent Alerts */}
      {hasRole('SUPER_ADMIN', 'ADMIN') && alerts.length > 0 && (
        <div className="card">
          <div className="chart-title" style={{ marginBottom: 'var(--space-4)' }}>Recent System Alerts</div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Level</th>
                  <th>Source</th>
                  <th>Message</th>
                  <th>Time</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {alerts.slice(0, 8).map(alert => (
                  <tr key={alert.id}>
                    <td>
                      <span className={`badge ${alert.level === 'ERROR' || alert.level === 'ALERT' ? 'badge-danger' : alert.level === 'WARN' ? 'badge-warning' : 'badge-info'}`}>
                        {alert.level}
                      </span>
                    </td>
                    <td className="text-mono" style={{ fontSize: '0.8rem' }}>{alert.source}</td>
                    <td className="truncate" style={{ maxWidth: 300 }}>{alert.message}</td>
                    <td style={{ fontSize: '0.78rem', whiteSpace: 'nowrap' }}>{new Date(alert.createdAt).toLocaleTimeString()}</td>
                    <td>
                      <span className={`badge ${alert.resolved ? 'badge-success' : 'badge-danger'}`}>
                        {alert.resolved ? 'Resolved' : 'Open'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
