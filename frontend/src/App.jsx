import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { SocketProvider } from './context/SocketContext.jsx';
import Landing   from './pages/Landing.jsx';
import Login     from './pages/Login.jsx';
import Register  from './pages/Register.jsx';
import Overview  from './pages/Overview.jsx';
import Events    from './pages/Events.jsx';
import ApiKeys   from './pages/ApiKeys.jsx';
import SystemHealth from './pages/SystemHealth.jsx';
import Tenants   from './pages/Tenants.jsx';
import Metrics   from './pages/Metrics.jsx';

function ProtectedRoute({ children, roles }) {
  const { user, loading, hasRole } = useAuth();
  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--color-bg)' }}>
      <div style={{ textAlign: 'center' }}>
        <div className="spinner" style={{ margin: '0 auto 16px' }} />
        <div style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>Authenticating…</div>
      </div>
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !hasRole(...roles)) return <Navigate to="/dashboard" replace />;
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
          <Routes>
            {/* Public */}
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Protected dashboard routes */}
            <Route path="/dashboard" element={<ProtectedRoute><Overview /></ProtectedRoute>} />
            <Route path="/events"    element={<ProtectedRoute><Events /></ProtectedRoute>} />
            <Route path="/metrics"   element={<ProtectedRoute><Metrics /></ProtectedRoute>} />

            <Route path="/tenants"   element={<ProtectedRoute roles={['SUPER_ADMIN','ADMIN']}><Tenants /></ProtectedRoute>} />
            <Route path="/api-keys"  element={<ProtectedRoute roles={['SUPER_ADMIN','ADMIN']}><ApiKeys /></ProtectedRoute>} />
            <Route path="/system"    element={<ProtectedRoute roles={['SUPER_ADMIN','ADMIN']}><SystemHealth /></ProtectedRoute>} />

            {/* Catch-all */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
