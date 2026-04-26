import React, { useState, useEffect } from 'react';
import { ClipboardList, Plus, Sparkles } from 'lucide-react';
import api from '../api/client';

export default function CarePlansPage() {
  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState('');
  const [plans, setPlans] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [newPlan, setNewPlan] = useState({ goals: '', interventions: [], start_date: '', review_date: '' });
  const [aiSuggestion, setAiSuggestion] = useState('');

  useEffect(() => {
    api.listPatients().then(p => {
      const list = Array.isArray(p) ? p : [];
      setPatients(list);
      if (list.length > 0) setSelectedPatient(list[0].id);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (selectedPatient) {
      api.getPatientCarePlans(selectedPatient).then(p => setPlans(Array.isArray(p) ? p : [])).catch(() => setPlans([]));
    }
  }, [selectedPatient]);

  const handleCreate = async (e) => {
    e.preventDefault();
    await api.createCarePlan({ patient_id: selectedPatient, ...newPlan });
    const p = await api.getPatientCarePlans(selectedPatient);
    setPlans(Array.isArray(p) ? p : []);
    setShowCreate(false);
  };

  const handleAISuggest = async (planId) => {
    const result = await api.getAISuggestions(planId);
    setAiSuggestion(result.suggestions);
  };

  return (
    <>
      <div className="page-header">
        <h2><ClipboardList size={24} /> Care Plans</h2>
        <div style={{ display: 'flex', gap: 10 }}>
          <select className="form-select" style={{ width: 220 }}
            value={selectedPatient} onChange={e => setSelectedPatient(e.target.value)}>
            {patients.map(p => (
              <option key={p.id} value={p.id}>{p.user?.first_name} {p.user?.last_name}</option>
            ))}
          </select>
          <button className="btn btn-primary btn-sm" onClick={() => setShowCreate(true)}>
            <Plus size={16} /> New Plan
          </button>
        </div>
      </div>
      <div className="page-body fade-in">
        {plans.length === 0 ? (
          <div className="empty-state">
            <div className="icon">📋</div>
            <h3>No Care Plans</h3>
            <p>Create a care plan to get started.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 16 }}>
            {plans.map(plan => (
              <div key={plan.id} className="card">
                <div className="card-header">
                  <div>
                    <span className={`badge ${plan.status === 'active' ? 'badge-risk-low' : plan.status === 'draft' ? 'badge-severity-warning' : 'badge-severity-info'}`}>
                      {plan.status}
                    </span>
                    <span style={{ marginLeft: 8, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      Created {new Date(plan.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <button className="btn btn-sm btn-secondary" onClick={() => handleAISuggest(plan.id)}>
                    <Sparkles size={14} /> AI Suggest
                  </button>
                </div>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontWeight: 600, marginBottom: 4 }}>Goals</div>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{plan.goals || 'No goals specified'}</p>
                </div>
                {plan.interventions && plan.interventions.length > 0 && (
                  <div style={{ marginBottom: 12 }}>
                    <div style={{ fontWeight: 600, marginBottom: 4 }}>Interventions</div>
                    <ul style={{ paddingLeft: 20, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                      {plan.interventions.map((int, i) => <li key={i}>{typeof int === 'string' ? int : JSON.stringify(int)}</li>)}
                    </ul>
                  </div>
                )}
                {plan.ai_suggestions && (
                  <div style={{ padding: 12, background: 'rgba(6, 182, 212, 0.08)', borderRadius: 8, border: '1px solid rgba(6, 182, 212, 0.2)' }}>
                    <div style={{ fontWeight: 600, color: 'var(--accent-cyan)', marginBottom: 4, fontSize: '0.85rem' }}>
                      <Sparkles size={14} style={{ display: 'inline', marginRight: 4 }} /> AI Suggestions
                    </div>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' }}>{plan.ai_suggestions}</p>
                  </div>
                )}
                <div style={{ display: 'flex', gap: 16, marginTop: 12, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {plan.start_date && <span>Start: {plan.start_date}</span>}
                  {plan.review_date && <span>Review: {plan.review_date}</span>}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* AI Suggestion Modal */}
        {aiSuggestion && (
          <div className="modal-overlay" onClick={() => setAiSuggestion('')}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3><Sparkles size={18} /> AI Care Suggestions</h3>
                <button className="btn btn-sm btn-secondary" onClick={() => setAiSuggestion('')}>✕</button>
              </div>
              <div style={{ whiteSpace: 'pre-wrap', color: 'var(--text-secondary)', lineHeight: 1.8 }}>{aiSuggestion}</div>
            </div>
          </div>
        )}

        {/* Create Modal */}
        {showCreate && (
          <div className="modal-overlay" onClick={() => setShowCreate(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3>Create Care Plan</h3>
                <button className="btn btn-sm btn-secondary" onClick={() => setShowCreate(false)}>✕</button>
              </div>
              <form onSubmit={handleCreate}>
                <div className="form-group">
                  <label className="form-label">Goals</label>
                  <textarea className="form-textarea" value={newPlan.goals}
                    onChange={e => setNewPlan(prev => ({ ...prev, goals: e.target.value }))}
                    placeholder="Describe care goals..." />
                </div>
                <div className="grid-2" style={{ gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Start Date</label>
                    <input type="date" className="form-input" value={newPlan.start_date}
                      onChange={e => setNewPlan(prev => ({ ...prev, start_date: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Review Date</label>
                    <input type="date" className="form-input" value={newPlan.review_date}
                      onChange={e => setNewPlan(prev => ({ ...prev, review_date: e.target.value }))} />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Create Plan</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
