import React, { useState } from 'react';
import DashboardLayout from '../components/DashboardLayout.jsx';
import { useFetch } from '../hooks/hooks.js';
import { metricsApi } from '../api/client.js';
import { EventsPerMinuteChart, VolumeChart } from '../components/Charts.jsx';

export default function Metrics() {
  const [window, setWindow] = useState('1h');
  const { data, loading, refetch } = useFetch(() => metricsApi.get({ window }), [window]);

  // Transform raw rows into Chart-friendly structure
  const buildChartData = () => {
    if (!data || data.length === 0) return [];
    
    // Group by periodStart
    const byTime = {};
    data.forEach(row => {
      const time = new Date(row.periodStart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      if (!byTime[time]) byTime[time] = { time, count: 0, users: 0, errors: 0, value: 0 };
      
      if (row.metricType === 'event_count') {
        byTime[time].count = row.value;
        byTime[time].value = row.value; // for volume area
      }
      if (row.metricType === 'unique_users') byTime[time].users = row.value;
      if (row.metricType === 'error_count')  byTime[time].errors = row.value;
    });

    return Object.values(byTime);
  };

  const chartData = buildChartData();

  return (
    <DashboardLayout>
      <div className="flex-between" style={{ marginBottom: 'var(--space-6)' }}>
        <div>
          <h1 style={{ marginBottom: 4 }}>Metrics Explorer</h1>
          <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>Historical aggregations and custom time windows</div>
        </div>
        <div className="flex-center gap-3">
          <select className="input" style={{ width: 140 }} value={window} onChange={e => setWindow(e.target.value)}>
            <option value="1m">1-Minute Buckets</option>
            <option value="5m">5-Minute Buckets</option>
            <option value="1h">Hourly Buckets</option>
            <option value="1d">Daily Buckets</option>
          </select>
          <button className="btn btn-ghost btn-sm" onClick={refetch}>↻ Refresh</button>
        </div>
      </div>

      <div className="grid grid-2" style={{ marginBottom: 'var(--space-6)' }}>
        <div className="card">
          <div className="chart-title">Event Volume Trend</div>
          {loading ? (
             <div style={{ height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span className="spinner" /></div>
          ) : (
            <VolumeChart data={chartData} />
          )}
        </div>
        
        <div className="card">
          <div className="chart-title flex-between">
            Raw Aggregations
             <span className="badge badge-info">{data?.length || 0} Records</span>
          </div>
          
          <div className="table-wrap" style={{ maxHeight: 220, overflowY: 'auto' }}>
            {loading ? (
              <div style={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span className="spinner" /></div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Period Start</th>
                    <th>Type</th>
                    <th>Value</th>
                  </tr>
                </thead>
                <tbody>
                  {(data || []).slice().reverse().slice(0, 50).map((r, i) => (
                    <tr key={i}>
                      <td style={{ whiteSpace: 'nowrap', fontSize: '0.8rem' }}>{new Date(r.periodStart).toLocaleString()}</td>
                      <td><span className="badge badge-purple">{r.metricType}</span></td>
                      <td style={{ fontWeight: 600 }}>{r.value.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
