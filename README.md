# ⚡ PulseAnalytics — Real-Time Analytics Platform

> A production-ready, multi-tenant, real-time event analytics platform built with **Node.js**, **React**, **PostgreSQL**, **Socket.IO**, and **Three.js**.

---

## 📖 What Is This?

**PulseAnalytics** is a full-stack SaaS analytics dashboard that lets you:

- **Ingest** millions of events per minute from any application via a simple REST API
- **Aggregate** events in real time using a background worker (1-min, 5-min, 1-hour, 1-day buckets)
- **Visualize** live metrics on a cinematic 3D dashboard — charts update via WebSocket the instant data arrives
- **Manage** multiple tenants, API keys, users and system health from one admin panel

It is designed to work like tools such as Mixpanel, Segment or Amplitude — but self-hosted and open.

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                   Client (React + Vite)                  │
│  Landing → Login/Register → Dashboard                   │
│  Three.js 3D Globe · Recharts · Socket.IO Client        │
└───────────────────────┬─────────────────────────────────┘
                        │  HTTPS / WSS
┌───────────────────────▼─────────────────────────────────┐
│               Backend (Node.js + Express)                │
│                                                          │
│  REST API                  WebSocket (Socket.IO)         │
│  ─────────────────         ────────────────────          │
│  POST /events  ──► Queue   Authenticated JWT rooms       │
│  GET  /metrics             broadcast 'metrics:update'    │
│  GET  /events              broadcast 'system:health'     │
│  GET  /tenants                                           │
│  POST /auth/register                                     │
│  POST /auth/login                                        │
│                                                          │
│  Background Worker (node-cron)                           │
│  ───────────────────────────                             │
│  Every  1 min → aggregate 1m & 5m windows               │
│  Every  1 hr  → aggregate 1h  window                    │
│  Every 24 hrs → aggregate 1d  window + cleanup           │
└───────────────────────┬─────────────────────────────────┘
                        │  Prisma ORM
┌───────────────────────▼─────────────────────────────────┐
│              PostgreSQL (NeonDB or local)                │
│  Tables: Tenant · User · ApiKey · Event ·               │
│          AggregatedMetric · SystemLog · TenantUsage      │
└─────────────────────────────────────────────────────────┘
```

### How an Event Flows End-to-End

```
Your App → POST /api/v1/events  (x-api-key header)
              │
              ▼
         Validate API key + tenant
              │
              ▼
         Insert raw Event row (PostgreSQL)
              │
              ▼ (every 60 seconds)
         Aggregation Worker polls unprocessed events
              │
              ├─► Count events per window
              ├─► Count unique users
              ├─► Count error events
              ├─► Write AggregatedMetric rows
              └─► Broadcast 'metrics:update' via Socket.IO
                         │
                         ▼
                  React Dashboard updates
                  stat cards + charts live ✅
```

---

## 🚀 Quick Start

### Prerequisites

| Tool | Version |
|------|---------|
| Node.js | ≥ 18 |
| npm | ≥ 9 |
| PostgreSQL | ≥ 14 (or a NeonDB connection string) |

---

### 1 — Clone & Install

```bash
git clone <your-repo-url>
cd Real_Time

# Install backend dependencies
cd backend && npm install

# Install frontend dependencies
cd ../frontend && npm install
```

---

### 2 — Configure Environment Variables

#### Backend — `backend/.env`

```env
# Database (NeonDB or local Postgres)
DATABASE_URL="postgresql://user:password@host/dbname?sslmode=require"

# Auth
JWT_SECRET="your-super-secret-jwt-key-change-this"
JWT_EXPIRES_IN="7d"

# Server
PORT=4000
NODE_ENV=development

# CORS
FRONTEND_URL="http://localhost:5173"

# Rate limiting (optional)
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=1000

# Alerting thresholds (optional)
ALERT_ERROR_THRESHOLD=0.05
ALERT_QUEUE_THRESHOLD=10000
```

#### Frontend — `frontend/.env`

```env
VITE_API_URL=http://localhost:4000
```

---

### 3 — Set Up the Database

```bash
cd backend

# Push schema to your database
npx prisma migrate deploy

# (Optional) Generate the Prisma client
npx prisma generate

# Seed with demo tenants, users, API keys and sample events
node src/seeds/seed.js
```

This creates:
- 3 demo tenants (Acme Corp, Beta Startup, Demo Tenant)
- A **Super Admin** account: `admin@analytics.dev` / `Admin@123456`
- A **Viewer** account: `viewer@acme.com` / `Viewer@123456`
- 500 historical sample events
- API keys for each tenant

---

### 4 — Run the Application

Open two terminals:

```bash
# Terminal 1 — Backend API + WebSocket server
cd backend
npm run dev
# Listening on http://localhost:4000

# Terminal 2 — Frontend dev server
cd frontend
npm run dev
# Listening on http://localhost:5173
```

Navigate to **http://localhost:5173** to see the 3D landing page.

---

## 🔌 Sending Events (API Integration)

You need an **API Key** from the dashboard (API Keys page).

### Send a single event

```bash
curl -X POST http://localhost:4000/api/v1/events \
  -H "Content-Type: application/json" \
  -H "x-api-key: ak_live_your_key_here" \
  -d '{
    "eventType": "page_view",
    "userId": "user_abc123",
    "metadata": {
      "page": "/pricing",
      "referrer": "google.com"
    }
  }'
```

### JavaScript SDK (fetch)

```js
async function track(eventType, userId, metadata = {}) {
  await fetch('http://localhost:4000/api/v1/events', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': 'ak_live_your_key_here',
    },
    body: JSON.stringify({ eventType, userId, metadata }),
  });
}

// Usage
track('button_click', 'user_42', { button: 'upgrade', plan: 'pro' });
track('purchase',     'user_42', { amount: 49.99, currency: 'USD' });
track('error',        'user_42', { code: 500, endpoint: '/api/checkout' });
```

> Events with `eventType` containing `"error"` are automatically counted in the **Error Rate** metric.

---

## 📡 WebSocket Events

All dashboard pages connect to the WebSocket server automatically when logged in.

| Event Name | Direction | Payload |
|---|---|---|
| `metrics:update` | Server → Client | `{ tenantId, eventCount, uniqueUsers, errorCount, errorRate, topEvents, timestamp }` |
| `system:health` | Server → Client | `{ pending, processed, failed, uptime, memoryMB, timestamp }` |

Clients are placed in `tenant:{tenantId}` rooms. Super Admins are also placed in the `admin` room and receive updates from all tenants.

---

## 👤 User Roles

| Role | Permissions |
|------|-------------|
| `SUPER_ADMIN` | Full access — all tenants, all keys, system health |
| `ADMIN` | Tenant-scoped admin — manage keys and users for their org |
| `VIEWER` | Read-only — view events and metrics for their org |

New registrations default to the **Viewer** role. An admin can promote users via the database or a future admin UI.

---

## 📁 Project Structure

```
Real_Time/
├── backend/
│   ├── src/
│   │   ├── config/          # Prisma client, env config
│   │   ├── controllers/     # Request handlers
│   │   ├── middleware/       # Auth, error handling, rate limiting
│   │   ├── repositories/     # Prisma DB queries
│   │   ├── routes/           # Express routers
│   │   ├── scripts/          # generateTraffic.js (dev simulator)
│   │   ├── seeds/            # seed.js
│   │   ├── services/         # Business logic
│   │   ├── websocket/        # Socket.IO server + broadcaster
│   │   ├── workers/          # aggregationWorker.js (node-cron)
│   │   └── server.js         # Entry point
│   ├── prisma/
│   │   └── schema.prisma
│   └── .env
│
└── frontend/
    └── src/
        ├── api/              # Axios client + API helpers
        ├── components/       # DashboardLayout, Charts, StatCard
        ├── context/          # AuthContext, SocketContext
        ├── hooks/            # useFetch, useSocket, useDebounce
        └── pages/
            ├── Landing.jsx   # 3D public landing page
            ├── Login.jsx
            ├── Register.jsx
            ├── Overview.jsx  # Live metrics dashboard
            ├── Events.jsx
            ├── Metrics.jsx
            ├── Tenants.jsx
            ├── ApiKeys.jsx
            └── SystemHealth.jsx
```

---

## 🛠 Development Scripts

```bash
# Backend
npm run dev        # Start with --watch (auto-restart on file change)
node src/seeds/seed.js                  # Re-seed the database
node src/scripts/generateTraffic.js     # Simulate live API traffic

# Frontend
npm run dev        # Start Vite dev server with HMR
npm run build      # Production build
npm run preview    # Preview production build locally
```

---

## 🔐 Security Notes

- All dashboard routes require a valid **JWT** (7-day expiry)
- Event ingestion uses **hashed API keys** — raw keys are shown only once
- WebSocket connections authenticate via the same JWT
- Helmet.js, CORS, and rate limiting are applied to all API routes
- Passwords are hashed with **bcrypt** (12 salt rounds)

---

## 📜 License

MIT — free to use, modify and deploy.
