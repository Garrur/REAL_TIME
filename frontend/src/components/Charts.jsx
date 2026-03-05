import React from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell, PieChart, Pie, Legend, LineChart, Line,
} from 'recharts';

// ── Shared tooltip style ──────────────────────────────────────────
const TooltipStyle = {
  contentStyle: { background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border)', borderRadius: 10, color: 'var(--color-text-primary)', fontSize: 12 },
  labelStyle: { color: 'var(--color-text-muted)', fontWeight: 600 },
};

const AXIS_STYLE = { fontSize: 11, fill: '#475569' };
const GRID_STYLE = { stroke: 'rgba(99,120,180,0.08)', strokeDasharray: '4 4' };

// ── Events Per Minute (Area) ──────────────────────────────────────
export function EventsPerMinuteChart({ data = [] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data} margin={{ top: 5, right: 5, bottom: 0, left: -10 }}>
        <defs>
          <linearGradient id="eventsGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor="#3b82f6" stopOpacity={0.25} />
            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid {...GRID_STYLE} />
        <XAxis dataKey="time" tick={AXIS_STYLE} axisLine={false} tickLine={false} />
        <YAxis tick={AXIS_STYLE} axisLine={false} tickLine={false} />
        <Tooltip {...TooltipStyle} />
        <Area type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={2} fill="url(#eventsGrad)" dot={false} activeDot={{ r: 5, fill: '#3b82f6' }} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

// ── Top Event Types (Bar) ──────────────────────────────────────────
const COLORS = ['#3b82f6', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ec4899', '#ef4444'];

export function TopEventsChart({ data = [] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 20, bottom: 0, left: 10 }}>
        <CartesianGrid {...GRID_STYLE} horizontal={false} />
        <XAxis type="number" tick={AXIS_STYLE} axisLine={false} tickLine={false} />
        <YAxis type="category" dataKey="eventType" tick={{ ...AXIS_STYLE, fill: '#64748b' }} axisLine={false} tickLine={false} width={85} />
        <Tooltip {...TooltipStyle} />
        <Bar dataKey="count" radius={[0, 5, 5, 0]}>
          {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

// ── Error Rate (Line) ──────────────────────────────────────────────
export function ErrorRateChart({ data = [] }) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <LineChart data={data} margin={{ top: 5, right: 5, bottom: 0, left: -10 }}>
        <CartesianGrid {...GRID_STYLE} />
        <XAxis dataKey="time" tick={AXIS_STYLE} axisLine={false} tickLine={false} />
        <YAxis tick={AXIS_STYLE} axisLine={false} tickLine={false} unit="%" domain={[0, 'auto']} />
        <Tooltip {...TooltipStyle} formatter={v => [`${(v * 100).toFixed(2)}%`, 'Error Rate']} />
        <Line type="monotone" dataKey="rate" stroke="#ef4444" strokeWidth={2} dot={false} activeDot={{ r: 5, fill: '#ef4444' }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

// ── Tenant Comparison (Bar) ────────────────────────────────────────
export function TenantComparisonChart({ data = [] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 5, right: 5, bottom: 5, left: -10 }}>
        <CartesianGrid {...GRID_STYLE} />
        <XAxis dataKey="tenantName" tick={{ ...AXIS_STYLE, fill: '#64748b' }} axisLine={false} tickLine={false} />
        <YAxis tick={AXIS_STYLE} axisLine={false} tickLine={false} />
        <Tooltip {...TooltipStyle} />
        <Bar dataKey="total" radius={[6, 6, 0, 0]}>
          {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

// ── Event Volume (24h Area) ───────────────────────────────────────
export function VolumeChart({ data = [] }) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <AreaChart data={data} margin={{ top: 5, right: 5, bottom: 0, left: -10 }}>
        <defs>
          <linearGradient id="volGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor="#8b5cf6" stopOpacity={0.25} />
            <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid {...GRID_STYLE} />
        <XAxis dataKey="time" tick={AXIS_STYLE} axisLine={false} tickLine={false} />
        <YAxis tick={AXIS_STYLE} axisLine={false} tickLine={false} />
        <Tooltip {...TooltipStyle} />
        <Area type="monotone" dataKey="value" stroke="#8b5cf6" strokeWidth={2} fill="url(#volGrad)" dot={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
