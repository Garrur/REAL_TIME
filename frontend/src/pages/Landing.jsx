import React, { useRef, useMemo, useEffect, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Sphere, MeshDistortMaterial, Float, Stars, Text3D, Center } from '@react-three/drei';
import * as THREE from 'three';
import { useNavigate } from 'react-router-dom';

// ── 3D Scene Components ───────────────────────────────────────────────────────

function ParticleField({ count = 3000 }) {
  const mesh = useRef();
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3]     = (Math.random() - 0.5) * 40;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 40;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 40;
    }
    return arr;
  }, [count]);

  useFrame(({ clock }) => {
    if (mesh.current) {
      mesh.current.rotation.y = clock.getElapsedTime() * 0.04;
      mesh.current.rotation.x = Math.sin(clock.getElapsedTime() * 0.02) * 0.1;
    }
  });

  return (
    <points ref={mesh}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.04} color="#6366f1" sizeAttenuation transparent opacity={0.7} />
    </points>
  );
}

function DataGlobe() {
  const group = useRef();
  const ringRef = useRef();
  const ring2Ref = useRef();

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (group.current) {
      group.current.rotation.y = t * 0.2;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z = t * 0.3;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.x = t * 0.25;
    }
  });

  return (
    <Float speed={1.5} rotationIntensity={0.3} floatIntensity={0.5}>
      <group ref={group}>
        {/* Core glowing sphere */}
        <Sphere args={[1.8, 64, 64]}>
          <MeshDistortMaterial
            color="#4f46e5"
            emissive="#4f46e5"
            emissiveIntensity={0.3}
            distort={0.25}
            speed={2}
            roughness={0.1}
            metalness={0.8}
            transparent
            opacity={0.9}
          />
        </Sphere>

        {/* Wireframe shell */}
        <Sphere args={[2.05, 24, 24]}>
          <meshBasicMaterial color="#818cf8" wireframe transparent opacity={0.12} />
        </Sphere>

        {/* Orbital ring 1 */}
        <mesh ref={ringRef} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.6, 0.015, 16, 120]} />
          <meshBasicMaterial color="#06b6d4" transparent opacity={0.6} />
        </mesh>

        {/* Orbital ring 2 */}
        <mesh ref={ring2Ref} rotation={[Math.PI / 4, 0, 0]}>
          <torusGeometry args={[3.0, 0.01, 16, 120]} />
          <meshBasicMaterial color="#a78bfa" transparent opacity={0.4} />
        </mesh>

        {/* Orbiting data points */}
        {[...Array(8)].map((_, i) => {
          const angle = (i / 8) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(angle) * 2.6, Math.sin(angle) * 0.3, Math.sin(angle) * 2.6]}>
              <sphereGeometry args={[0.07, 8, 8]} />
              <meshStandardMaterial color={i % 2 === 0 ? '#22d3ee' : '#a78bfa'} emissive={i % 2 === 0 ? '#22d3ee' : '#a78bfa'} emissiveIntensity={1} />
            </mesh>
          );
        })}
      </group>
    </Float>
  );
}

function GridFloor() {
  return (
    <gridHelper
      args={[60, 60, '#1e1b4b', '#1e1b4b']}
      position={[0, -6, 0]}
      rotation={[0, 0, 0]}
    />
  );
}

function Scene() {
  return (
    <>
      <ambientLight intensity={0.3} />
      <pointLight position={[10, 10, 10]} color="#6366f1" intensity={3} />
      <pointLight position={[-10, -5, -10]} color="#06b6d4" intensity={2} />
      <spotLight position={[0, 15, 0]} color="#ffffff" intensity={1} angle={0.4} penumbra={1} />

      <Stars radius={80} depth={60} count={4000} factor={3} saturation={0} fade speed={1} />
      <ParticleField count={2500} />
      <DataGlobe />
      <GridFloor />
    </>
  );
}

// ── Animated Counter ──────────────────────────────────────────────────────────
function Counter({ target, suffix = '', duration = 2000 }) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let start = 0;
    const step = target / (duration / 16);
    const id = setInterval(() => {
      start += step;
      if (start >= target) { setVal(target); clearInterval(id); }
      else setVal(Math.floor(start));
    }, 16);
    return () => clearInterval(id);
  }, [target, duration]);
  return <>{val.toLocaleString()}{suffix}</>;
}

// ── Main Landing Page ─────────────────────────────────────────────────────────
export default function Landing() {
  const navigate = useNavigate();

  const features = [
    { icon: '⚡', title: 'Real-Time Ingestion', desc: 'Process millions of events per minute with sub-100ms latency using our distributed pipeline.' },
    { icon: '🌐', title: 'Multi-Tenant Ready', desc: 'Isolated per-organisation analytics with fine-grained role-based access control built in.' },
    { icon: '📊', title: 'Live Dashboards', desc: 'WebSocket-powered charts update instantly as events arrive — no manual refresh needed.' },
    { icon: '🔑', title: 'API-First Design', desc: 'Fire-and-forget event ingestion via secure API keys with sliding-window rate limiting.' },
    { icon: '🛡️', title: 'Smart Alerting', desc: 'Automatic error-rate and queue-backlog alerts before they impact your users.' },
    { icon: '📈', title: 'Historical Metrics', desc: '1-minute to 1-day aggregation buckets stored indefinitely for trend analysis and export.' },
  ];

  const stats = [
    { value: 1000000, suffix: '+', label: 'Events / Day' },
    { value: 99, suffix: '.9%', label: 'Uptime SLA' },
    { value: 50, suffix: 'ms', label: 'Avg Latency' },
    { value: 3, suffix: 'x', label: 'Faster Insights' },
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-bg)', overflowX: 'hidden', fontFamily: 'var(--font-sans)' }}>

      {/* ── Navbar ── */}
      <nav style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 var(--space-8)', height: 64,
        background: 'rgba(9, 9, 25, 0.75)', backdropFilter: 'blur(20px)',
        borderBottom: '1px solid var(--color-border)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 12,
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 18, boxShadow: '0 0 20px rgba(99,102,241,0.5)'
          }}>⚡</div>
          <span style={{ fontWeight: 800, fontSize: '1.1rem', color: '#fff' }}>
            Pulse<span style={{ color: '#818cf8' }}>Analytics</span>
          </span>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/login')}>Sign In</button>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/register')}>Sign Up</button>
          <button className="btn btn-primary btn-sm" onClick={() => navigate('/login')}>Get Started →</button>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section style={{ position: 'relative', height: '100vh', display: 'flex', alignItems: 'center' }}>
        {/* 3D Canvas fills background */}
        <div style={{ position: 'absolute', inset: 0 }}>
          <Canvas camera={{ position: [0, 1, 9], fov: 55 }} gl={{ antialias: true }} style={{ background: 'transparent' }}>
            <Scene />
            <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={0.3} maxPolarAngle={Math.PI / 1.8} minPolarAngle={Math.PI / 3} />
          </Canvas>
        </div>

        {/* Gradient overlay */}
        <div style={{
          position: 'absolute', inset: 0,
          background: 'radial-gradient(ellipse at 30% 50%, rgba(79,70,229,0.08) 0%, transparent 60%), linear-gradient(to right, rgba(9,9,25,0.85) 40%, transparent 80%)',
          pointerEvents: 'none'
        }} />

        {/* Hero copy */}
        <div style={{ position: 'relative', zIndex: 2, padding: '0 var(--space-8)', maxWidth: 640, marginTop: 64 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.3)',
            padding: '6px 14px', borderRadius: 99, marginBottom: 'var(--space-5)',
            fontSize: '0.78rem', color: '#a5b4fc', fontWeight: 600, letterSpacing: '0.05em'
          }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#6366f1', display: 'inline-block', boxShadow: '0 0 8px #6366f1' }} />
            NOW IN PRODUCTION · REAL-TIME ANALYTICS
          </div>

          <h1 style={{
            fontSize: 'clamp(2.4rem, 6vw, 4rem)', fontWeight: 900, lineHeight: 1.12,
            background: 'linear-gradient(135deg, #ffffff 40%, #818cf8 80%, #22d3ee)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            marginBottom: 'var(--space-5)'
          }}>
            Analytics That Move<br />at the Speed of Data
          </h1>

          <p style={{ fontSize: '1.05rem', color: 'var(--color-text-muted)', lineHeight: 1.7, marginBottom: 'var(--space-7)', maxWidth: 520 }}>
            Ingest, aggregate and visualise millions of events in real time. Multi-tenant, WebSocket-live, and API-first — built for production from day one.
          </p>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button
              className="btn btn-primary"
              style={{ fontSize: '1rem', padding: '14px 32px', borderRadius: 12, boxShadow: '0 0 40px rgba(99,102,241,0.4)' }}
              onClick={() => navigate('/login')}
            >
              🚀 Open Dashboard
            </button>
            <button
              className="btn btn-ghost"
              style={{ fontSize: '1rem', padding: '14px 28px', borderRadius: 12 }}
              onClick={() => document.getElementById('features').scrollIntoView({ behavior: 'smooth' })}
            >
              Learn More ↓
            </button>
          </div>
        </div>

        {/* Scroll hint */}
        <div style={{ position: 'absolute', bottom: 32, left: '50%', transform: 'translateX(-50%)', textAlign: 'center', color: 'var(--color-text-muted)', fontSize: '0.75rem', animation: 'bounce 2s infinite' }}>
          <div style={{ fontSize: '1.2rem', marginBottom: 4 }}>↓</div>
          Scroll to explore
        </div>
      </section>

      {/* ── Stats ── */}
      <section style={{ padding: 'var(--space-12) var(--space-8)', background: 'rgba(99,102,241,0.05)', borderTop: '1px solid var(--color-border)', borderBottom: '1px solid var(--color-border)' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-6)', textAlign: 'center' }}>
          {stats.map((s, i) => (
            <div key={i}>
              <div style={{ fontSize: 'clamp(2rem, 5vw, 3rem)', fontWeight: 900, color: '#818cf8', lineHeight: 1 }}>
                <Counter target={s.value} suffix={s.suffix} duration={2500} />
              </div>
              <div style={{ marginTop: 8, color: 'var(--color-text-muted)', fontSize: '0.9rem', fontWeight: 500 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" style={{ padding: 'var(--space-16) var(--space-8)' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 'var(--space-12)' }}>
            <h2 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.8rem)', fontWeight: 800, color: '#fff', marginBottom: 'var(--space-3)' }}>
              Everything you need, nothing you don't
            </h2>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '1rem', maxWidth: 540, margin: '0 auto' }}>
              A full-stack analytics platform built on Node.js, PostgreSQL, Redis and WebSockets — production-ready out of the box.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 'var(--space-5)' }}>
            {features.map((f, i) => (
              <div key={i} className="card" style={{
                transition: 'transform 0.2s, box-shadow 0.2s',
                cursor: 'default',
                borderColor: 'rgba(99,102,241,0.15)',
              }}
              onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 20px 60px rgba(99,102,241,0.2)'; }}
              onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = ''; }}
              >
                <div style={{
                  width: 48, height: 48, borderRadius: 14,
                  background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(139,92,246,0.2))',
                  border: '1px solid rgba(99,102,241,0.3)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '1.4rem', marginBottom: 'var(--space-4)'
                }}>
                  {f.icon}
                </div>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#fff', marginBottom: 'var(--space-2)' }}>{f.title}</h3>
                <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem', lineHeight: 1.65 }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section style={{
        padding: 'var(--space-16) var(--space-8)',
        background: 'radial-gradient(ellipse at 50% 100%, rgba(99,102,241,0.15) 0%, transparent 70%)',
        borderTop: '1px solid var(--color-border)',
        textAlign: 'center'
      }}>
        <div style={{ maxWidth: 620, margin: '0 auto' }}>
          <h2 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.6rem)', fontWeight: 800, color: '#fff', marginBottom: 'var(--space-4)' }}>
            Ready to go live?
          </h2>
          <p style={{ color: 'var(--color-text-muted)', marginBottom: 'var(--space-7)', fontSize: '1rem', lineHeight: 1.7 }}>
            Log in to your dashboard and start streaming events in under 60 seconds.
          </p>
          <button
            className="btn btn-primary"
            style={{ fontSize: '1.05rem', padding: '16px 40px', borderRadius: 14, boxShadow: '0 0 60px rgba(99,102,241,0.35)' }}
            onClick={() => navigate('/login')}
          >
            🚀 Launch Dashboard
          </button>
          <div style={{ marginTop: 'var(--space-5)', display: 'flex', gap: 'var(--space-5)', justifyContent: 'center', flexWrap: 'wrap' }}>
            {['✅ No credit card required', '✅ Instant setup', '✅ Open source stack'].map(t => (
              <span key={t} style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>{t}</span>
            ))}
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer style={{ padding: 'var(--space-6) var(--space-8)', borderTop: '1px solid var(--color-border)', textAlign: 'center', color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>
        © 2026 PulseAnalytics · Built with Node.js, React, PostgreSQL & WebSockets
      </footer>

      <style>{`
        @keyframes bounce {
          0%, 100% { transform: translateX(-50%) translateY(0); }
          50% { transform: translateX(-50%) translateY(-8px); }
        }
      `}</style>
    </div>
  );
}
