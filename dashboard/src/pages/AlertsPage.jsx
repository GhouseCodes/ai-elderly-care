import React, { useState, useEffect } from 'react';
import { Bell, Check, CheckCheck, Filter } from 'lucide-react';
import api from '../api/client';

export default function AlertsPage() {
  const [alerts, setAlerts] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const fetchAlerts = () => {
    const severity = filter === 'all' ? undefined : filter;
    api.listAlerts(severity)
      .then(a => { setAlerts(Array.isArray(a) ? a : []); setLoading(false); })
      .catch(() => setLoading(false));
  };

  useEffect(() => { fetchAlerts(); }, [filter]);

  const handleAcknowledge = async (id) => {
    await api.acknowledgeAlert(id);
    fetchAlerts();
  };

  const handleAcknowledgeAll = async () => {
    await api.acknowledgeAllAlerts();
    fetchAlerts();
  };

  return (
    <>
      <div className="page-header">
        <h2><Bell size={24} /> Alert Inbox</h2>
        <div style={{ display: 'flex', gap: 10 }}>
          <select className="form-select" style={{ width: 140 }} value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="all">All Severity</option>
            <option value="critical">Critical</option>
            <option value="warning">Warning</option>
            <option value="info">Info</option>
          </select>
          <button className="btn btn-secondary btn-sm" onClick={handleAcknowledgeAll}>
            <CheckCheck size={16} /> Ack All
          </button>
        </div>
      </div>
      <div className="page-body fade-in">
        {loading ? (
          <div className="empty-state"><p>Loading alerts...</p></div>
        ) : alerts.length === 0 ? (
          <div className="empty-state">
            <div className="icon">🔔</div>
            <h3>All Clear</h3>
            <p>No alerts matching your filter.</p>
          </div>
        ) : (
          <div className="card" style={{ padding: 12 }}>
            {alerts.map(a => (
              <div key={a.id} className={`alert-card ${a.severity}`}
                style={{ opacity: a.is_acknowledged ? 0.5 : 1 }}>
                <div className={`alert-dot ${a.severity}`} />
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <span className={`badge badge-severity-${a.severity}`} style={{ marginBottom: 6, display: 'inline-block' }}>
                        {a.severity}
                      </span>
                      <span className="badge badge-severity-info" style={{ marginLeft: 6 }}>{a.alert_type?.replace(/_/g, ' ')}</span>
                    </div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {new Date(a.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.9rem', marginTop: 6 }}>{a.message}</p>
                  {a.ai_summary && (
                    <p style={{ fontSize: '0.8rem', color: 'var(--accent-cyan)', marginTop: 4, fontStyle: 'italic' }}>
                      AI: {a.ai_summary}
                    </p>
                  )}
                </div>
                {!a.is_acknowledged && (
                  <button className="btn btn-sm btn-secondary" onClick={() => handleAcknowledge(a.id)}
                    title="Acknowledge">
                    <Check size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
