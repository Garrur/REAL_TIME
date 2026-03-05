import axios from 'axios';

export const apiClient = axios.create({
  baseURL: (import.meta.env.VITE_API_URL || 'http://localhost:4000') + '/api/v1',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT to every request
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auto-logout on 401
apiClient.interceptors.response.use(
  r => r,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// ── API helpers ──────────────────────────────────────────
export const metricsApi = {
  get: (params) => apiClient.get('/metrics', { params }).then(r => r.data.data),
  comparison: (params) => apiClient.get('/metrics/comparison', { params }).then(r => r.data.data),
  alerts: () => apiClient.get('/metrics/alerts').then(r => r.data.data),
  exportCSV: (params) => apiClient.get('/metrics/export', { params, responseType: 'blob' }).then(r => r.data),
};

export const eventsApi = {
  list: (params) => apiClient.get('/events', { params }).then(r => r.data.data),
  topTypes: (params) => apiClient.get('/events/top-types', { params }).then(r => r.data.data),
  ingest: (event, apiKey) => axios.post(
    (import.meta.env.VITE_API_URL || 'http://localhost:4000') + '/api/v1/events',
    event,
    { headers: { 'x-api-key': apiKey } }
  ).then(r => r.data),
};

export const authApi = {
  login: (data) => apiClient.post('/auth/login', data).then(r => r.data.data),
  me: () => apiClient.get('/auth/me').then(r => r.data.data),
};

export const tenantsApi = {
  list: () => apiClient.get('/tenants').then(r => r.data.data),
  create: (data) => apiClient.post('/tenants', data).then(r => r.data.data),
};

export const queueApi = {
  status: () => apiClient.get('/queue/status').then(r => r.data.data),
};

export const apiKeysApi = {
  list: () => apiClient.get('/api-keys').then(r => r.data.data),
  create: (data) => apiClient.post('/api-keys', data).then(r => r.data),
  revoke: (id) => apiClient.delete(`/api-keys/${id}`).then(r => r.data),
};
