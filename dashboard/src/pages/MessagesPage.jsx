import React, { useState, useEffect } from 'react';
import { MessageSquare, Send, Check } from 'lucide-react';
import api from '../api/client';

export default function MessagesPage() {
  const [tab, setTab] = useState('inbox');
  const [inbox, setInbox] = useState([]);
  const [sent, setSent] = useState([]);
  const [showCompose, setShowCompose] = useState(false);
  const [msg, setMsg] = useState({ receiver_id: '', content: '', msg_type: 'text' });

  useEffect(() => {
    api.getInbox().then(m => setInbox(Array.isArray(m) ? m : [])).catch(() => {});
    api.getSentMessages().then(m => setSent(Array.isArray(m) ? m : [])).catch(() => {});
  }, []);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!msg.receiver_id || !msg.content) return;
    await api.sendMessage(msg);
    const s = await api.getSentMessages();
    setSent(Array.isArray(s) ? s : []);
    setShowCompose(false);
    setMsg({ receiver_id: '', content: '', msg_type: 'text' });
  };

  const messages = tab === 'inbox' ? inbox : sent;

  return (
    <>
      <div className="page-header">
        <h2><MessageSquare size={24} /> Messages</h2>
        <button className="btn btn-primary btn-sm" onClick={() => setShowCompose(true)}>
          <Send size={16} /> Compose
        </button>
      </div>
      <div className="page-body fade-in">
        <div className="tabs">
          <button className={`tab ${tab === 'inbox' ? 'active' : ''}`} onClick={() => setTab('inbox')}>
            Inbox ({inbox.length})
          </button>
          <button className={`tab ${tab === 'sent' ? 'active' : ''}`} onClick={() => setTab('sent')}>
            Sent ({sent.length})
          </button>
        </div>

        {messages.length === 0 ? (
          <div className="empty-state">
            <div className="icon">💬</div>
            <h3>No Messages</h3>
            <p>{tab === 'inbox' ? 'Your inbox is empty.' : 'No sent messages.'}</p>
          </div>
        ) : (
          <div className="card" style={{ padding: 8 }}>
            {messages.map(m => (
              <div key={m.id} className="alert-card info"
                onClick={() => !m.is_read && api.markMessageRead(m.id)}
                style={{ opacity: m.is_read ? 0.7 : 1 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {tab === 'inbox' ? `From: ${m.sender_id?.slice(0, 8)}...` : `To: ${m.receiver_id?.slice(0, 8)}...`}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {new Date(m.sent_at).toLocaleString()}
                    </span>
                  </div>
                  <p style={{ marginTop: 6, fontSize: '0.9rem' }}>{m.content}</p>
                  <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                    <span className="badge badge-severity-info">{m.msg_type}</span>
                    {m.is_read && <span style={{ fontSize: '0.75rem', color: 'var(--accent-green)' }}><Check size={12} /> Read</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {showCompose && (
          <div className="modal-overlay" onClick={() => setShowCompose(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3>Compose Message</h3>
                <button className="btn btn-sm btn-secondary" onClick={() => setShowCompose(false)}>✕</button>
              </div>
              <form onSubmit={handleSend}>
                <div className="form-group">
                  <label className="form-label">Recipient User ID</label>
                  <input className="form-input" value={msg.receiver_id} required
                    onChange={e => setMsg(prev => ({ ...prev, receiver_id: e.target.value }))}
                    placeholder="Paste user UUID" />
                </div>
                <div className="form-group">
                  <label className="form-label">Message Type</label>
                  <select className="form-select" value={msg.msg_type}
                    onChange={e => setMsg(prev => ({ ...prev, msg_type: e.target.value }))}>
                    <option value="text">Text</option>
                    <option value="alert">Alert</option>
                    <option value="video_call_invite">Video Call Invite</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Content</label>
                  <textarea className="form-textarea" value={msg.content} required
                    onChange={e => setMsg(prev => ({ ...prev, content: e.target.value }))}
                    placeholder="Type your message..." />
                </div>
                <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setShowCompose(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary"><Send size={14} /> Send</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
