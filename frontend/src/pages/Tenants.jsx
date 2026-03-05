import React, { useState } from 'react';
import DashboardLayout from '../components/DashboardLayout.jsx';
import { useFetch } from '../hooks/hooks.js';
import { tenantsApi } from '../api/client.js';

export default function Tenants() {
  const { data: tenants, loading, refetch } = useFetch(() => tenantsApi.list());
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: '', plan: 'FREE' });

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await tenantsApi.create(form);
      setForm({ name: '', plan: 'FREE' });
      refetch();
    } catch (err) {
      alert('Failed to create tenant');
    } finally {
      setCreating(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="flex-between" style={{ marginBottom: 'var(--space-6)' }}>
        <div>
          <h1 style={{ marginBottom: 4 }}>Tenants</h1>
          <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>Manage sub-organizations and billing tiers</div>
        </div>
      </div>

      <div className="grid grid-3" style={{ alignItems: 'start' }}>
        <div className="card" style={{ gridColumn: 'span 2' }}>
          <div className="chart-title">Organization Tenants</div>
          {loading ? (
            <div style={{ textAlign: 'center', padding: 'var(--space-6)' }}><span className="spinner" style={{ margin: 'auto' }}/></div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Tenant ID</th>
                    <th>Name</th>
                    <th>Plan</th>
                    <th>Added On</th>
                  </tr>
                </thead>
                <tbody>
                  {(tenants || []).map(t => (
                    <tr key={t.id}>
                      <td className="text-mono" style={{ fontSize: '0.75rem', fontWeight: 600 }}>{t.id}</td>
                      <td style={{ fontWeight: 600 }}>{t.name}</td>
                      <td>
                        <span className={`badge ${t.plan === 'ENTERPRISE' ? 'badge-purple' : t.plan === 'PRO' ? 'badge-info' : 'badge-warning'}`}>
                          {t.plan}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.8rem' }}>{new Date(t.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="chart-title">Create Tenant</div>
          <form onSubmit={handleCreate} className="flex-col gap-4">
            <div className="form-group">
              <label className="form-label">Organization Name</label>
              <input 
                className="input" 
                placeholder="e.g. Acme Corp" 
                value={form.name} 
                onChange={e => setForm({ ...form, name: e.target.value })} 
                required 
                maxLength={100}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Billing Plan</label>
              <select 
                className="input" 
                value={form.plan} 
                onChange={e => setForm({ ...form, plan: e.target.value })}
              >
                <option value="FREE">Free Tier</option>
                <option value="PRO">Pro Tier</option>
                <option value="ENTERPRISE">Enterprise</option>
              </select>
            </div>
            <button className="btn btn-primary" type="submit" disabled={creating} style={{ width: '100%', justifyContent: 'center' }}>
              {creating ? <span className="spinner" style={{ width: 18, height: 18 }} /> : '+ Add Tenant'}
            </button>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}
