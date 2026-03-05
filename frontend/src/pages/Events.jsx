import React, { useState } from 'react';
import DashboardLayout from '../components/DashboardLayout.jsx';
import { useFetch, useDebounce } from '../hooks/hooks.js';
import { eventsApi } from '../api/client.js';

export default function Events() {
  const [eventType, setEventType] = useState('');
  const debouncedType = useDebounce(eventType, 500);
  
  const { data, loading, refetch } = useFetch(
    () => eventsApi.list({ event_type: debouncedType, limit: 100 }),
    [debouncedType]
  );

  const events = data?.events || [];

  return (
    <DashboardLayout>
      <div className="flex-between" style={{ marginBottom: 'var(--space-6)' }}>
        <div>
          <h1 style={{ marginBottom: 4 }}>Events Log</h1>
          <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>Raw event stream (Recent 100)</div>
        </div>
        <div className="flex-center gap-3">
          <input 
            type="text" 
            placeholder="Filter by event_type..." 
            className="input" 
            style={{ width: 200 }} 
            value={eventType}
            onChange={e => setEventType(e.target.value)}
          />
          <button className="btn btn-ghost btn-sm" onClick={refetch}>↻ Refresh</button>
        </div>
      </div>

      <div className="card" style={{ padding: 0 }}>
        {loading && <div style={{ padding: 'var(--space-6)', textAlign: 'center' }}><span className="spinner" style={{ margin: 'auto' }}/></div>}
        {!loading && events.length === 0 && (
          <div style={{ padding: 'var(--space-8)', textAlign: 'center', color: 'var(--color-text-muted)' }}>
            No events found.
          </div>
        )}
        {!loading && events.length > 0 && (
          <div className="table-wrap" style={{ border: 'none', borderRadius: 0 }}>
            <table>
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Event Type</th>
                  <th>User ID</th>
                  <th>Metadata</th>
                </tr>
              </thead>
              <tbody>
                {events.map(ev => (
                  <tr key={ev.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>{new Date(ev.timestamp).toLocaleString()}</td>
                    <td>
                      <span className="badge badge-purple">{ev.eventType}</span>
                    </td>
                    <td className="text-mono" style={{ fontSize: '0.8rem' }}>{ev.userId}</td>
                    <td className="text-mono truncate" style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', maxWidth: 400 }}>
                      {JSON.stringify(ev.metadata)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
