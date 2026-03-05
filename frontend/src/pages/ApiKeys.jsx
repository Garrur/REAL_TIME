import React, { useState, useEffect } from 'react';
import DashboardLayout from '../components/DashboardLayout.jsx';
import { useFetch } from '../hooks/hooks.js';
import { apiKeysApi, tenantsApi } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function ApiKeys() {
  const { hasRole } = useAuth();
  const isSuperAdmin = hasRole('SUPER_ADMIN');

  const { data: keys, loading, refetch } = useFetch(() => apiKeysApi.list());

  // Load tenants directly so we avoid stale-closure issues with useFetch deps
  const [tenants, setTenants] = useState([]);
  useEffect(() => {
    if (isSuperAdmin) {
      tenantsApi.list().then(setTenants).catch(() => {});
    }
  }, [isSuperAdmin]);
  const [creating, setCreating] = useState(false);
  const [label, setLabel] = useState('');
  const [tenantId, setTenantId] = useState('');
  const [newKey, setNewKey] = useState(null);
  const [error, setError] = useState(null);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError(null);
    if (isSuperAdmin && !tenantId) {
      setError('Please select a tenant for this API key.');
      return;
    }
    setCreating(true);
    try {
      const payload = { label };
      if (isSuperAdmin) payload.tenant_id = tenantId;
      const res = await apiKeysApi.create(payload);
      setNewKey(res.data);
      setLabel('');
      setTenantId('');
      refetch();
    } catch (err) {
      setError(err?.response?.data?.error || 'Failed to create key');
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (id) => {
    if (!confirm('Are you sure you want to revoke this API key? This action cannot be undone.')) return;
    try {
      await apiKeysApi.revoke(id);
      refetch();
    } catch {
      alert('Failed to revoke key');
    }
  };

  return (
    <DashboardLayout>
      <div className="flex-between" style={{ marginBottom: 'var(--space-6)' }}>
        <div>
          <h1 style={{ marginBottom: 4 }}>API Keys</h1>
          <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>Manage your ingress keys for event collection</div>
        </div>
      </div>

      {newKey && (
        <div className="alert-banner success" style={{ marginBottom: 'var(--space-6)', display: 'block' }}>
          <h4 style={{ marginBottom: '0.5rem', color: '#fff' }}>✅ Key Created — Copy It Now!</h4>
          <p style={{ marginBottom: '1rem', fontSize: '0.85rem' }}>This secret key will NOT be shown again.</p>
          <div style={{ background: 'rgba(0,0,0,0.4)', padding: '12px 16px', borderRadius: 'var(--radius-md)', fontFamily: 'var(--font-mono)', fontSize: '1rem', color: 'var(--color-primary)', wordBreak: 'break-all' }}>
            {newKey.rawKey}
          </div>
          <button className="btn btn-ghost btn-sm" style={{ marginTop: '1rem' }} onClick={() => setNewKey(null)}>Dismiss</button>
        </div>
      )}

      <div className="grid grid-3" style={{ alignItems: 'start' }}>
        {/* Keys Table */}
        <div className="card" style={{ gridColumn: 'span 2' }}>
          <div className="chart-title flex-between">
            Active Keys
            <span className="badge badge-info">{(keys || []).length} total</span>
          </div>
          {loading ? (
            <div style={{ textAlign: 'center', padding: 'var(--space-6)' }}><span className="spinner" style={{ margin: 'auto' }} /></div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Label</th>
                    {isSuperAdmin && <th>Tenant</th>}
                    <th>Prefix</th>
                    <th>Status</th>
                    <th>Calls</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(keys || []).map(key => (
                    <tr key={key.id}>
                      <td style={{ fontWeight: 600 }}>{key.label}</td>
                      {isSuperAdmin && <td style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>{key.tenant?.name || '—'}</td>}
                      <td className="text-mono" style={{ fontSize: '0.8rem' }}>{key.keyPrefix}••••••••••••</td>
                      <td>
                        <span className={`badge ${key.isActive ? 'badge-success' : 'badge-danger'}`}>
                          {key.isActive ? 'Active' : 'Revoked'}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.8rem' }}>{(key.totalCalls || 0).toLocaleString()}</td>
                      <td style={{ fontSize: '0.8rem' }}>{new Date(key.createdAt).toLocaleDateString()}</td>
                      <td>
                        {key.isActive && (
                          <button className="btn btn-danger btn-sm" onClick={() => handleRevoke(key.id)}>Revoke</button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {(!keys || keys.length === 0) && (
                    <tr><td colSpan={isSuperAdmin ? 7 : 6} style={{ textAlign: 'center', padding: 'var(--space-4)', color: 'var(--color-text-muted)' }}>No API keys found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Create Form */}
        <div className="card">
          <div className="chart-title">Generate New Key</div>
          {error && (
            <div className="alert-banner error" style={{ marginBottom: 'var(--space-4)', padding: 'var(--space-3) var(--space-4)', fontSize: '0.82rem' }}>
              {error}
            </div>
          )}
          <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            {isSuperAdmin && (
              <div className="form-group">
                <label className="form-label">Tenant</label>
                <select className="input" value={tenantId} onChange={e => setTenantId(e.target.value)} required>
                  <option value="">— Select Tenant —</option>
                  {(tenants || []).map(t => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
            )}
            <div className="form-group">
              <label className="form-label">Key Label</label>
              <input
                className="input"
                placeholder="e.g. Production Mobile App"
                value={label}
                onChange={e => setLabel(e.target.value)}
                required
                maxLength={50}
              />
            </div>
            <button className="btn btn-primary" type="submit" disabled={creating} style={{ width: '100%', justifyContent: 'center' }}>
              {creating ? 'Generating…' : '+ Generate Key'}
            </button>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}
