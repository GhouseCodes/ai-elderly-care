import React, { useState, useEffect } from 'react';
import { FileText, Plus, Sparkles, Clock } from 'lucide-react';
import api from '../api/client';

export default function ShiftNotesPage() {
  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState('');
  const [notes, setNotes] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [newNote, setNewNote] = useState({ manual_notes: '', shift: 'day' });

  useEffect(() => {
    api.listPatients().then(p => {
      const list = Array.isArray(p) ? p : [];
      setPatients(list);
      if (list.length > 0) setSelectedPatient(list[0].id);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (selectedPatient) {
      api.getShiftNotes(selectedPatient).then(n => setNotes(Array.isArray(n) ? n : [])).catch(() => setNotes([]));
    }
  }, [selectedPatient]);

  const handleCreate = async (e) => {
    e.preventDefault();
    await api.createShiftNote({ patient_id: selectedPatient, ...newNote });
    const n = await api.getShiftNotes(selectedPatient);
    setNotes(Array.isArray(n) ? n : []);
    setShowCreate(false);
    setNewNote({ manual_notes: '', shift: 'day' });
  };

  const shiftColors = { day: 'var(--accent-amber)', evening: 'var(--accent-purple)', night: 'var(--accent-blue)' };

  return (
    <>
      <div className="page-header">
        <h2><FileText size={24} /> Shift Notes</h2>
        <div style={{ display: 'flex', gap: 10 }}>
          <select className="form-select" style={{ width: 220 }}
            value={selectedPatient} onChange={e => setSelectedPatient(e.target.value)}>
            {patients.map(p => (
              <option key={p.id} value={p.id}>{p.user?.first_name} {p.user?.last_name}</option>
            ))}
          </select>
          <button className="btn btn-primary btn-sm" onClick={() => setShowCreate(true)}>
            <Plus size={16} /> New Note
          </button>
        </div>
      </div>
      <div className="page-body fade-in">
        {notes.length === 0 ? (
          <div className="empty-state"><div className="icon">📝</div><h3>No Shift Notes</h3><p>Create your first shift note.</p></div>
        ) : (
          <div style={{ display: 'grid', gap: 12 }}>
            {notes.map(note => (
              <div key={note.id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: shiftColors[note.shift] || 'var(--text-muted)' }} />
                    <span style={{ fontWeight: 600, textTransform: 'capitalize' }}>{note.shift} Shift</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    <Clock size={14} />
                    {new Date(note.created_at).toLocaleString()}
                  </div>
                </div>
                {note.manual_notes && (
                  <div style={{ marginBottom: 12 }}>
                    <div style={{ fontWeight: 500, fontSize: '0.85rem', marginBottom: 4 }}>Manual Notes</div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{note.manual_notes}</p>
                  </div>
                )}
                {note.ai_handoff_summary && (
                  <div style={{ padding: 12, background: 'rgba(6, 182, 212, 0.08)', borderRadius: 8, border: '1px solid rgba(6, 182, 212, 0.2)' }}>
                    <div style={{ fontWeight: 600, color: 'var(--accent-cyan)', marginBottom: 4, fontSize: '0.85rem' }}>
                      <Sparkles size={14} style={{ display: 'inline', marginRight: 4 }} /> AI Handoff Summary
                    </div>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' }}>{note.ai_handoff_summary}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {showCreate && (
          <div className="modal-overlay" onClick={() => setShowCreate(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3>Create Shift Note</h3>
                <button className="btn btn-sm btn-secondary" onClick={() => setShowCreate(false)}>✕</button>
              </div>
              <form onSubmit={handleCreate}>
                <div className="form-group">
                  <label className="form-label">Shift</label>
                  <select className="form-select" value={newNote.shift}
                    onChange={e => setNewNote(prev => ({ ...prev, shift: e.target.value }))}>
                    <option value="day">Day</option>
                    <option value="evening">Evening</option>
                    <option value="night">Night</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" style={{ minHeight: 150 }} value={newNote.manual_notes}
                    onChange={e => setNewNote(prev => ({ ...prev, manual_notes: e.target.value }))}
                    placeholder="Describe patient status, events, and any concerns..." />
                </div>
                <p style={{ fontSize: '0.8rem', color: 'var(--accent-cyan)', marginBottom: 16 }}>
                  💡 An AI handoff summary will be automatically generated when you submit.
                </p>
                <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Create & Generate Summary</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
