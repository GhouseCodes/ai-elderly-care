import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ArrowLeft, Heart, Activity, Pill, Brain, FileText, AlertTriangle, Phone, Trash2 } from 'lucide-react';
import api from '../api/client';

export default function PatientDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [overview, setOverview] = useState(null);
  const [vitals, setVitals] = useState([]);
  const [meds, setMeds] = useState([]);
  const [activeTab, setActiveTab] = useState('vitals');
  const [vitalType, setVitalType] = useState('heart_rate');
  const [trends, setTrends] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.getPatientOverview(id).catch(() => null),
      api.getPatientMedications(id).catch(() => []),
    ]).then(([o, m]) => {
      setOverview(o);
      setMeds(Array.isArray(m) ? m : []);
      setLoading(false);
    });
  }, [id]);

  useEffect(() => {
    api.getVitalTrends(id, vitalType, 30)
      .then(t => setTrends(t))
      .catch(() => null);
  }, [id, vitalType]);

  const handleDeleteMed = async (medId) => {
    if (!window.confirm('Are you sure you want to delete this medication?')) return;
    try {
      await api.deleteMedication(medId);
      const m = await api.getPatientMedications(id);
      setMeds(Array.isArray(m) ? m : []);
    } catch (err) {
      alert('Failed to delete medication: ' + err.message);
    }
  };

  if (loading) return <div className="page-body"><div className="empty-state">Loading patient...</div></div>;
  if (!overview) return <div className="page-body"><div className="empty-state"><h3>Patient not found</h3></div></div>;

  const p = overview.patient;
  const age = p.date_of_birth ? Math.floor((Date.now() - new Date(p.date_of_birth)) / 31557600000) : '—';

  return (
    <>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/patients')}><ArrowLeft size={16} /></button>
          <div className={`patient-avatar risk-${p.risk_tier}`} style={{ width: 44, height: 44, fontSize: '1rem' }}>
            {p.user?.first_name?.[0]}{p.user?.last_name?.[0]}
          </div>
          <div>
            <h2 style={{ margin: 0 }}>{p.user?.first_name} {p.user?.last_name}</h2>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', gap: 12 }}>
              <span>Age: {age}</span>
              <span>Blood: {p.blood_type || '—'}</span>
              <span className={`badge badge-risk-${p.risk_tier}`}>{p.risk_tier} risk</span>
            </div>
          </div>
        </div>
        {p.emergency_contact_phone && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            <Phone size={14} /> {p.emergency_contact_name}: {p.emergency_contact_phone}
          </div>
        )}
      </div>
      <div className="page-body fade-in">
        {/* Quick Stats */}
        <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
          {(overview.latest_vitals || []).slice(0, 4).map((v, i) => (
            <div className="stat-card" key={i}>
              <div className={`stat-icon ${v.is_anomaly ? 'red' : 'cyan'}`}><Activity size={20} /></div>
              <div>
                <div className="stat-value">{v.value}<span style={{ fontSize: '0.8rem', fontWeight: 400 }}> {v.unit}</span></div>
                <div className="stat-label">{v.type.replace(/_/g, ' ')}</div>
                {v.is_anomaly && <div className="stat-change down">⚠ Anomaly</div>}
              </div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="tabs">
          {['vitals', 'medications', 'alerts', 'info'].map(tab => (
            <button key={tab} className={`tab ${activeTab === tab ? 'active' : ''}`}
              onClick={() => setActiveTab(tab)}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {/* Vitals Tab */}
        {activeTab === 'vitals' && (
          <div className="card">
            <div className="card-header">
              <div className="card-title">Vital Sign Trends</div>
              <select className="form-select" style={{ width: 180 }}
                value={vitalType} onChange={e => setVitalType(e.target.value)}>
                <option value="heart_rate">Heart Rate</option>
                <option value="bp_systolic">BP Systolic</option>
                <option value="bp_diastolic">BP Diastolic</option>
                <option value="spo2">SpO2</option>
                <option value="glucose">Glucose</option>
                <option value="temperature">Temperature</option>
              </select>
            </div>
            <div className="chart-container" style={{ height: 320 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trends?.data || []}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="recorded_at" tick={{ fontSize: 10 }}
                    tickFormatter={v => new Date(v).toLocaleDateString()} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }} />
                  <Line type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3, fill: '#3b82f6' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            {trends && (
              <div style={{ display: 'flex', gap: 24, marginTop: 16, color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                <span>Avg: <b>{trends.average}</b></span>
                <span>Min: <b>{trends.min}</b></span>
                <span>Max: <b>{trends.max}</b></span>
                <span>Anomalies: <b style={{ color: trends.anomaly_count > 0 ? 'var(--accent-red)' : 'inherit' }}>{trends.anomaly_count}</b></span>
              </div>
            )}
          </div>
        )}

        {/* Medications Tab */}
        {activeTab === 'medications' && (
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            {meds.length === 0 ? (
              <div className="empty-state"><Pill size={40} style={{ opacity: 0.3 }} /><p>No medications prescribed</p></div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr><th>Medication</th><th>Dosage</th><th>Form</th><th>Frequency</th><th>Schedule</th><th>Refills</th><th>Status</th><th style={{ textAlign: 'right' }}>Actions</th></tr>
                </thead>
                <tbody>
                  {meds.map(m => (
                    <tr key={m.id}>
                      <td style={{ fontWeight: 600 }}>{m.name}</td>
                      <td>{m.dosage}</td>
                      <td><span className="badge badge-severity-info">{m.form}</span></td>
                      <td>{m.frequency.replace(/_/g, ' ')}</td>
                      <td>{(m.scheduled_times || []).join(', ') || '—'}</td>
                      <td>{m.refill_remaining}</td>
                      <td><span className={`badge ${m.is_active ? 'badge-risk-low' : 'badge-risk-high'}`}>{m.is_active ? 'Active' : 'Inactive'}</span></td>
                      <td style={{ textAlign: 'right' }}>
                        <button 
                          className="btn btn-sm btn-secondary" 
                          style={{ color: 'var(--accent-red)', padding: '4px 8px' }}
                          onClick={() => handleDeleteMed(m.id)}
                          title="Delete Medication"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Alerts Tab */}
        {activeTab === 'alerts' && (
          <div className="card">
            {(overview.active_alerts || []).length === 0 ? (
              <div className="empty-state"><AlertTriangle size={40} style={{ opacity: 0.3 }} /><p>No active alerts</p></div>
            ) : (
              (overview.active_alerts || []).map(a => (
                <div key={a.id} className={`alert-card ${a.severity}`}>
                  <div className={`alert-dot ${a.severity}`} />
                  <div>
                    <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>{a.message}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>
                      {new Date(a.created_at).toLocaleString()} · {a.type}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Info Tab */}
        {activeTab === 'info' && (
          <div className="grid-2" style={{ gap: 20 }}>
            <div className="card">
              <div className="card-title" style={{ marginBottom: 16 }}>Medical Information</div>
              <div style={{ display: 'grid', gap: 12 }}>
                {[
                  ['Gender', p.gender],
                  ['Blood Type', p.blood_type],
                  ['Allergies', p.allergies],
                  ['Medical Conditions', p.medical_conditions],
                  ['Date of Birth', p.date_of_birth],
                ].map(([label, val]) => (
                  <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{label}</span>
                    <span style={{ fontWeight: 500, fontSize: '0.9rem' }}>{val || '—'}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="card">
              <div className="card-title" style={{ marginBottom: 16 }}>Emergency Contact</div>
              <div style={{ display: 'grid', gap: 12 }}>
                {[
                  ['Name', p.emergency_contact_name],
                  ['Phone', p.emergency_contact_phone],
                  ['GPS Latitude', p.gps_latitude],
                  ['GPS Longitude', p.gps_longitude],
                  ['Last Active', p.last_active ? new Date(p.last_active).toLocaleString() : null],
                ].map(([label, val]) => (
                  <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{label}</span>
                    <span style={{ fontWeight: 500, fontSize: '0.9rem' }}>{val ?? '—'}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
