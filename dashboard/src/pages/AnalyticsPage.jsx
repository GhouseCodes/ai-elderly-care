import React, { useState, useEffect } from 'react';
import { BarChart3, TrendingUp } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, AreaChart, Area } from 'recharts';
import api from '../api/client';

export default function AnalyticsPage() {
  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState('');
  const [compliance, setCompliance] = useState(null);
  const [moodData, setMoodData] = useState([]);
  const [heatmapData, setHeatmapData] = useState([]);

  useEffect(() => {
    api.listPatients().then(p => {
      const list = Array.isArray(p) ? p : [];
      setPatients(list);
      if (list.length > 0) setSelectedPatient(list[0].id);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (selectedPatient) {
      api.getComplianceStats(selectedPatient).then(setCompliance).catch(() => null);
      api.getMoodTrends(selectedPatient).then(d => setMoodData(d?.data || [])).catch(() => []);
      api.getMedicationHeatmap(selectedPatient).then(d => setHeatmapData(d?.data || [])).catch(() => []);
    }
  }, [selectedPatient]);

  const moodMap = { happy: 5, neutral: 3, sad: 2, anxious: 2, pain: 1 };
  const moodChartData = moodData.map(d => ({
    date: new Date(d.date).toLocaleDateString(),
    score: d.mood_score || moodMap[d.mood] || 3,
    mood: d.mood,
  }));

  const complianceChartData = compliance ? [
    { name: 'Taken', value: compliance.taken, fill: '#10b981' },
    { name: 'Missed', value: compliance.missed, fill: '#ef4444' },
    { name: 'Skipped', value: compliance.skipped, fill: '#f59e0b' },
    { name: 'Late', value: compliance.late || 0, fill: '#8b5cf6' },
  ] : [];

  return (
    <>
      <div className="page-header">
        <h2><BarChart3 size={24} /> Analytics</h2>
        <select className="form-select" style={{ width: 220 }}
          value={selectedPatient} onChange={e => setSelectedPatient(e.target.value)}>
          {patients.map(p => (
            <option key={p.id} value={p.id}>{p.user?.first_name} {p.user?.last_name}</option>
          ))}
        </select>
      </div>
      <div className="page-body fade-in">
        {/* Compliance Chart */}
        <div className="grid-2" style={{ gap: 20, marginBottom: 20 }}>
          <div className="card">
            <div className="card-header">
              <div className="card-title">Medication Compliance Breakdown</div>
            </div>
            <div className="chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={complianceChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }} />
                  <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                    {complianceChartData.map((entry, i) => (
                      <rect key={i} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div className="card-title">Mood Trends</div>
              <TrendingUp size={18} style={{ color: 'var(--accent-cyan)' }} />
            </div>
            <div className="chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={moodChartData}>
                  <defs>
                    <linearGradient id="moodGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ec4899" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#ec4899" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis domain={[0, 5]} tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }} />
                  <Area type="monotone" dataKey="score" stroke="#ec4899" fill="url(#moodGrad)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Medication Heatmap */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">Medication Compliance Heatmap (30 Days)</div>
          </div>
          {heatmapData.length === 0 ? (
            <div className="empty-state"><p>No medication log data available</p></div>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
              {heatmapData.map((cell, i) => {
                const colors = { taken: '#10b981', missed: '#ef4444', skipped: '#f59e0b', pending: '#334155' };
                return (
                  <div key={i} title={`${cell.day} ${cell.hour}:00 — ${cell.status}`}
                    style={{
                      width: 16, height: 16, borderRadius: 3,
                      background: colors[cell.status] || '#334155',
                      opacity: 0.8,
                    }} />
                );
              })}
            </div>
          )}
          <div style={{ display: 'flex', gap: 16, marginTop: 12, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {[['Taken', '#10b981'], ['Missed', '#ef4444'], ['Skipped', '#f59e0b']].map(([label, color]) => (
              <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <div style={{ width: 10, height: 10, borderRadius: 2, background: color }} />{label}
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
