import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Search, Filter, Plus, ChevronRight } from 'lucide-react';
import api from '../api/client';

export default function PatientsPage() {
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.listPatients(riskFilter || undefined)
      .then(p => { setPatients(Array.isArray(p) ? p : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [riskFilter]);

  const filtered = patients.filter(p => {
    const name = `${p.user?.first_name} ${p.user?.last_name}`.toLowerCase();
    return name.includes(search.toLowerCase());
  });

  return (
    <>
      <div className="page-header">
        <h2><Users size={24} /> Patients</h2>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input className="form-input" placeholder="Search patients..."
              style={{ paddingLeft: 36, width: 240 }}
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="form-select" style={{ width: 140 }}
            value={riskFilter} onChange={e => setRiskFilter(e.target.value)}>
            <option value="">All Tiers</option>
            <option value="low">Low Risk</option>
            <option value="medium">Medium Risk</option>
            <option value="high">High Risk</option>
          </select>
        </div>
      </div>
      <div className="page-body fade-in">
        {loading ? (
          <div className="empty-state"><p>Loading patients...</p></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="icon">👥</div>
            <h3>No Patients Found</h3>
            <p style={{ marginTop: 8 }}>Register patients via the mobile app to see them here.</p>
          </div>
        ) : (
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Age</th>
                  <th>Conditions</th>
                  <th>Risk Tier</th>
                  <th>Blood Type</th>
                  <th>Emergency Contact</th>
                  <th>Last Active</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => {
                  const age = p.date_of_birth ? Math.floor((Date.now() - new Date(p.date_of_birth)) / 31557600000) : '—';
                  return (
                    <tr key={p.id} onClick={() => navigate(`/patients/${p.id}`)} style={{ cursor: 'pointer' }}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div className={`patient-avatar risk-${p.risk_tier}`}>
                            {p.user?.first_name?.[0]}{p.user?.last_name?.[0]}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600 }}>{p.user?.first_name} {p.user?.last_name}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{p.user?.email}</div>
                          </div>
                        </div>
                      </td>
                      <td>{age}</td>
                      <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {p.medical_conditions || '—'}
                      </td>
                      <td><span className={`badge badge-risk-${p.risk_tier}`}>{p.risk_tier}</span></td>
                      <td>{p.blood_type || '—'}</td>
                      <td>{p.emergency_contact_name || '—'}</td>
                      <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {p.last_active ? new Date(p.last_active).toLocaleDateString() : '—'}
                      </td>
                      <td><ChevronRight size={16} style={{ color: 'var(--text-muted)' }} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
