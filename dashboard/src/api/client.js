/**
 * ElderCare AI — API Client
 * Centralized HTTP client for all backend communication.
 */

const API_BASE = '/api/v1';

class ApiClient {
  constructor() {
    this.token = localStorage.getItem('eldercare_token');
  }

  setToken(token) {
    this.token = token;
    localStorage.setItem('eldercare_token', token);
  }

  clearToken() {
    this.token = null;
    localStorage.removeItem('eldercare_token');
    localStorage.removeItem('eldercare_user');
  }

  getUser() {
    const raw = localStorage.getItem('eldercare_user');
    return raw ? JSON.parse(raw) : null;
  }

  setUser(user) {
    localStorage.setItem('eldercare_user', JSON.stringify(user));
  }

  async request(path, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
      ...options.headers,
    };

    const resp = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });

    if (resp.status === 401) {
      this.clearToken();
      window.location.href = '/login';
      throw new Error('Unauthorized');
    }

    if (!resp.ok) {
      const err = await resp.json().catch(() => ({ detail: 'Request failed' }));
      throw new Error(err.detail || `HTTP ${resp.status}`);
    }

    return resp.json();
  }

  // Auth
  login(email, password) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  register(data) {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  getMe() {
    return this.request('/auth/me');
  }

  // Patients
  listPatients(riskTier) {
    const qs = riskTier ? `?risk_tier=${riskTier}` : '';
    return this.request(`/patients/${qs}`);
  }

  getPatient(id) {
    return this.request(`/patients/${id}`);
  }

  getPatientOverview(id) {
    return this.request(`/patients/${id}/overview`);
  }

  updatePatient(id, data) {
    return this.request(`/patients/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // Medications
  getPatientMedications(patientId) {
    return this.request(`/medications/patient/${patientId}`);
  }

  createMedication(patientId, data) {
    return this.request(`/medications/patient/${patientId}`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  updateMedication(medId, data) {
    return this.request(`/medications/${medId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  deleteMedication(medId) {
    return this.request(`/medications/${medId}`, {
      method: 'DELETE',
    });
  }


  getMedicationLogs(patientId) {
    return this.request(`/medications/logs/${patientId}`);
  }

  getComplianceStats(patientId) {
    return this.request(`/medications/compliance/${patientId}`);
  }

  // Vitals
  getPatientVitals(patientId, type, days = 7) {
    const qs = type ? `?vital_type=${type}&days=${days}` : `?days=${days}`;
    return this.request(`/vitals/patient/${patientId}${qs}`);
  }

  getVitalTrends(patientId, type = 'heart_rate', days = 30) {
    return this.request(`/vitals/trends/${patientId}?vital_type=${type}&days=${days}`);
  }

  recordVitalForPatient(patientId, data) {
    return this.request(`/vitals/patient/${patientId}`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Alerts
  listAlerts(severity, acknowledged) {
    const params = new URLSearchParams();
    if (severity) params.set('severity', severity);
    if (acknowledged !== undefined) params.set('acknowledged', acknowledged);
    const qs = params.toString() ? `?${params}` : '';
    return this.request(`/alerts/${qs}`);
  }

  getPatientAlerts(patientId) {
    return this.request(`/alerts/patient/${patientId}`);
  }

  acknowledgeAlert(alertId) {
    return this.request(`/alerts/${alertId}/acknowledge`, { method: 'PUT' });
  }

  acknowledgeAllAlerts() {
    return this.request('/alerts/acknowledge-all', { method: 'PUT' });
  }

  // Emergency
  getActiveEmergencies() {
    return this.request('/emergency/active');
  }

  acknowledgeEmergency(eventId) {
    return this.request(`/emergency/${eventId}/acknowledge`, { method: 'PUT' });
  }

  resolveEmergency(eventId, notes) {
    return this.request(`/emergency/${eventId}/resolve?notes=${encodeURIComponent(notes || '')}`, { method: 'PUT' });
  }

  // Care Plans
  getPatientCarePlans(patientId) {
    return this.request(`/care-plans/patient/${patientId}`);
  }

  createCarePlan(data) {
    return this.request('/care-plans/', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  getAISuggestions(planId) {
    return this.request(`/care-plans/${planId}/ai-suggest`, { method: 'POST' });
  }

  // Shift Notes
  getShiftNotes(patientId) {
    return this.request(`/shift-notes/patient/${patientId}`);
  }

  createShiftNote(data) {
    return this.request('/shift-notes/', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Messages
  getInbox() {
    return this.request('/messages/inbox');
  }

  getSentMessages() {
    return this.request('/messages/sent');
  }

  sendMessage(data) {
    return this.request('/messages/', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  markMessageRead(msgId) {
    return this.request(`/messages/${msgId}/read`, { method: 'PUT' });
  }

  // Analytics
  getDashboardAnalytics() {
    return this.request('/analytics/dashboard');
  }

  getMedicationHeatmap(patientId, days = 30) {
    return this.request(`/analytics/medication-heatmap/${patientId}?days=${days}`);
  }

  getMoodTrends(patientId, days = 30) {
    return this.request(`/analytics/mood-trends/${patientId}?days=${days}`);
  }

  // Journal
  getPatientJournal(patientId) {
    return this.request(`/journal/patient/${patientId}`);
  }

  // Family
  getFamilyUpdates(patientId) {
    return this.request(`/family/updates/${patientId}`);
  }

  generateFamilyUpdate(patientId) {
    return this.request(`/family/generate/${patientId}`, { method: 'POST' });
  }

  // AI
  getAIHealthCheck() {
    return this.request('/ai/health-check');
  }
}

export const api = new ApiClient();
export default api;
