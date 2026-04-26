import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Users, Bell, AlertTriangle, Pill, Activity, Heart, TrendingUp, Shield } from 'lucide-react';
import api from '../api/client';

const RISK_COLORS = { low: '#10b981', medium: '#f59e0b', high: '#ef4444' };

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      api.getDashboardAnalytics().catch(() => null),
      api.listAlerts('', false).catch(() => []),
      api.listPatients().catch(() => []),
    ]).then(([s, a, p]) => {
      setStats(s);
      setAlerts(Array.isArray(a) ? a.slice(0, 5) : []);
      setPatients(Array.isArray(p) ? p : []);
      setLoading(false);
    });
  }, []);

  const riskData = stats ? [
    { name: 'Low', value: stats.risk_distribution?.low || 0, color: RISK_COLORS.low },
    { name: 'Medium', value: stats.risk_distribution?.medium || 0, color: RISK_COLORS.medium },
    { name: 'High', value: stats.risk_distribution?.high || 0, color: RISK_COLORS.high },
  ] : [];

  // Mock trend data for chart
  const trendData = Array.from({ length: 14 }, (_, i) => ({
    day: `Day ${i + 1}`,
    compliance: 75 + Math.random() * 20,
    alerts: Math.floor(Math.random() * 5),
  }));

  return (
    <>
      <div className="page-header">
        <h2><Activity size={24} /> Dashboard</h2>
        <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
          {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </span>
      </div>
      <div className="page-body fade-in">
        {/* Stats Grid */}
        <div className="stats-grid">
          <div className="stat-card" style={{ '--stat-color': 'var(--accent-blue)' }}>
            <div className="stat-icon blue"><Users size={22} /></div>
            <div>
              <div className="stat-value">{stats?.total_patients ?? '—'}</div>
              <div className="stat-label">Total Patients</div>
              <div className="stat-change up">↑ Active monitoring</div>
            </div>
          </div>
          <div className="stat-card" style={{ '--stat-color': 'var(--accent-red)' }}>
            <div className="stat-icon red"><Bell size={22} /></div>
            <div>
              <div className="stat-value">{stats?.active_alerts ?? '—'}</div>
              <div className="stat-label">Active Alerts</div>
              <div className="stat-change down">Needs attention</div>
            </div>
          </div>
          <div className="stat-card" style={{ '--stat-color': 'var(--accent-amber)' }}>
            <div className="stat-icon amber"><AlertTriangle size={22} /></div>
            <div>
              <div className="stat-value">{stats?.active_emergencies ?? '0'}</div>
              <div className="stat-label">Active Emergencies</div>
            </div>
          </div>
          <div className="stat-card" style={{ '--stat-color': 'var(--accent-green)' }}>
            <div className="stat-icon green"><Pill size={22} /></div>
            <div>
              <div className="stat-value">{stats?.medication_compliance ?? '—'}%</div>
              <div className="stat-label">Medication Compliance</div>
              <div className="stat-change up">Last 7 days</div>
            </div>
          </div>
        </div>

        <div className="grid-2" style={{ gap: 20 }}>
          {/* Compliance Trend Chart */}
          <div className="card">
            <div className="card-header">
              <div>
                <div className="card-title">Compliance Trend</div>
                <div className="card-subtitle">14-day medication compliance overview</div>
              </div>
              <TrendingUp size={18} style={{ color: 'var(--accent-green)' }} />
            </div>
            <div className="chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData}>
                  <defs>
                    <linearGradient id="compGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                  <YAxis domain={[60, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: 8, fontSize: '0.85rem',
                    }}
                  />
                  <Area type="monotone" dataKey="compliance" stroke="#3b82f6" fill="url(#compGrad)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Risk Distribution */}
          <div className="card">
            <div className="card-header">
              <div>
                <div className="card-title">Patient Risk Distribution</div>
                <div className="card-subtitle">Current risk tier breakdown</div>
              </div>
              <Shield size={18} style={{ color: 'var(--accent-purple)' }} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
              <div style={{ width: 160, height: 160 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={riskData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={4} dataKey="value">
                      {riskData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div style={{ flex: 1 }}>
                {riskData.map(r => (
                  <div key={r.name} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                    <div style={{ width: 10, height: 10, borderRadius: '50%', background: r.color }} />
                    <span style={{ flex: 1, fontSize: '0.9rem' }}>{r.name} Risk</span>
                    <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>{r.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Recent Alerts + Patient List */}
        <div className="grid-2" style={{ gap: 20, marginTop: 20 }}>
          <div className="card">
            <div className="card-header">
              <div className="card-title">Recent Alerts</div>
              <button className="btn btn-sm btn-secondary" onClick={() => navigate('/alerts')}>View All</button>
            </div>
            {alerts.length === 0 ? (
              <div className="empty-state"><div className="icon">🔔</div><p>No active alerts</p></div>
            ) : (
              alerts.map(a => (
                <div key={a.id} className={`alert-card ${a.severity}`}>
                  <div className={`alert-dot ${a.severity}`} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: 500 }}>{a.message}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>
                      {new Date(a.created_at).toLocaleString()} · <span className={`badge badge-severity-${a.severity}`}>{a.severity}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="card">
            <div className="card-header">
              <div className="card-title">Patients</div>
              <button className="btn btn-sm btn-secondary" onClick={() => navigate('/patients')}>View All</button>
            </div>
            {patients.length === 0 ? (
              <div className="empty-state"><div className="icon">👥</div><p>No patients registered</p></div>
            ) : (
              patients.slice(0, 6).map(p => (
                <div key={p.id}
                  onClick={() => navigate(`/patients/${p.id}`)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0',
                    borderBottom: '1px solid var(--border-subtle)', cursor: 'pointer',
                  }}>
                  <div className={`patient-avatar risk-${p.risk_tier}`}>
                    {p.user?.first_name?.[0]}{p.user?.last_name?.[0]}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>{p.user?.first_name} {p.user?.last_name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{p.medical_conditions || 'No conditions listed'}</div>
                  </div>
                  <span className={`badge badge-risk-${p.risk_tier}`}>{p.risk_tier}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </>
  );
}
