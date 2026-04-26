import React, { useState, useEffect } from 'react';
import { Pill, Search, Plus, Trash2 } from 'lucide-react';
import api from '../api/client';

export default function MedicationsPage() {
  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState('');
  const [meds, setMeds] = useState([]);
  const [compliance, setCompliance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newMed, setNewMed] = useState({ name: '', dosage: '', form: 'tablet', frequency: 'daily', scheduled_times: [], instructions: '' });

  useEffect(() => {
    api.listPatients().then(p => {
      const list = Array.isArray(p) ? p : [];
      setPatients(list);
      if (list.length > 0) setSelectedPatient(list[0].id);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (selectedPatient) {
      api.getPatientMedications(selectedPatient).then(m => setMeds(Array.isArray(m) ? m : [])).catch(() => setMeds([]));
      api.getComplianceStats(selectedPatient).then(setCompliance).catch(() => null);
    }
  }, [selectedPatient]);

  const handleAddMed = async (e) => {
    e.preventDefault();
    await api.createMedication(selectedPatient, newMed);
    const m = await api.getPatientMedications(selectedPatient);
    setMeds(Array.isArray(m) ? m : []);
    setShowAdd(false);
    setNewMed({ name: '', dosage: '', form: 'tablet', frequency: 'daily', scheduled_times: [], instructions: '' });
  };

  const handleDeleteMed = async (medId) => {
    if (!window.confirm('Are you sure you want to delete this medication? This will mark it as inactive.')) return;
    try {
      await api.deleteMedication(medId);
      const m = await api.getPatientMedications(selectedPatient);
      setMeds(Array.isArray(m) ? m : []);
    } catch (err) {
      alert('Failed to delete medication: ' + err.message);
    }
  };

  const patientName = (id) => {
    const p = patients.find(x => x.id === id);
    return p ? `${p.user?.first_name} ${p.user?.last_name}` : '';
  };

  return (
    <>
      <div className="page-header">
        <h2><Pill size={24} /> Medication Manager</h2>
        <div style={{ display: 'flex', gap: 10 }}>
          <select className="form-select" style={{ width: 220 }}
            value={selectedPatient} onChange={e => setSelectedPatient(e.target.value)}>
            {patients.map(p => (
              <option key={p.id} value={p.id}>{p.user?.first_name} {p.user?.last_name}</option>
            ))}
          </select>
          <button className="btn btn-primary btn-sm" onClick={() => setShowAdd(true)}>
            <Plus size={16} /> Add Medication
          </button>
        </div>
      </div>
      <div className="page-body fade-in">
        {/* Compliance Stats */}
        {compliance && (
          <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(5, 1fr)', marginBottom: 20 }}>
            {[
              { label: 'Total Scheduled', value: compliance.total_scheduled, color: 'blue' },
              { label: 'Taken', value: compliance.taken, color: 'green' },
              { label: 'Missed', value: compliance.missed, color: 'red' },
              { label: 'Skipped', value: compliance.skipped, color: 'amber' },
              { label: 'Compliance Rate', value: `${compliance.compliance_rate}%`, color: 'purple' },
            ].map(s => (
              <div className="stat-card" key={s.label}>
                <div>
                  <div className="stat-value" style={{ fontSize: '1.5rem' }}>{s.value}</div>
                  <div className="stat-label">{s.label}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Medications Table */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {meds.length === 0 ? (
            <div className="empty-state"><Pill size={40} style={{ opacity: 0.3 }} /><p>No medications for this patient</p></div>
          ) : (
            <table className="data-table">
              <thead>
                <tr><th>Medication</th><th>Dosage</th><th>Form</th><th>Frequency</th><th>Schedule</th><th>Refills Left</th><th>Instructions</th><th>Status</th><th style={{ textAlign: 'right' }}>Actions</th></tr>
              </thead>
              <tbody>
                {meds.map(m => (
                  <tr key={m.id}>
                    <td style={{ fontWeight: 600 }}>{m.name}</td>
                    <td>{m.dosage}</td>
                    <td>{m.form}</td>
                    <td>{m.frequency.replace(/_/g, ' ')}</td>
                    <td>{(m.scheduled_times || []).join(', ') || '—'}</td>
                    <td>
                      <span style={{ color: m.refill_remaining <= 3 ? 'var(--accent-red)' : 'var(--text-primary)', fontWeight: 600 }}>
                        {m.refill_remaining}
                      </span>
                    </td>
                    <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.instructions || '—'}</td>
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

        {/* Add Medication Modal */}
        {showAdd && (
          <div className="modal-overlay" onClick={() => setShowAdd(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3>Add Medication for {patientName(selectedPatient)}</h3>
                <button className="btn btn-sm btn-secondary" onClick={() => setShowAdd(false)}>✕</button>
              </div>
              <form onSubmit={handleAddMed}>
                <div className="grid-2" style={{ gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Medication Name</label>
                    <input className="form-input" required value={newMed.name}
                      onChange={e => setNewMed(prev => ({ ...prev, name: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Dosage</label>
                    <input className="form-input" required placeholder="e.g., 500mg" value={newMed.dosage}
                      onChange={e => setNewMed(prev => ({ ...prev, dosage: e.target.value }))} />
                  </div>
                </div>
                <div className="grid-2" style={{ gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Form</label>
                    <select className="form-select" value={newMed.form}
                      onChange={e => setNewMed(prev => ({ ...prev, form: e.target.value }))}>
                      <option value="tablet">Tablet</option>
                      <option value="capsule">Capsule</option>
                      <option value="liquid">Liquid</option>
                      <option value="injection">Injection</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Frequency</label>
                    <select className="form-select" value={newMed.frequency}
                      onChange={e => setNewMed(prev => ({ ...prev, frequency: e.target.value }))}>
                      <option value="daily">Daily</option>
                      <option value="twice_daily">Twice Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="as_needed">As Needed</option>
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Instructions</label>
                  <textarea className="form-textarea" value={newMed.instructions} placeholder="Take after meals..."
                    onChange={e => setNewMed(prev => ({ ...prev, instructions: e.target.value }))} />
                </div>
                <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setShowAdd(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Add Medication</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
