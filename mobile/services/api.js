/**
 * ElderCare AI — Mobile API Service
 */
import * as SecureStore from 'expo-secure-store';

const API_BASE = 'http://10.166.21.28:8000/api/v1'; // Actual Wi-Fi IP for physical device testing

class MobileApiClient {
  constructor() {
    this.token = null;
  }

  async init() {
    this.token = await SecureStore.getItemAsync('eldercare_token');
  }

  async setToken(token) {
    this.token = token;
    await SecureStore.setItemAsync('eldercare_token', token);
  }

  async clearToken() {
    this.token = null;
    await SecureStore.deleteItemAsync('eldercare_token');
    await SecureStore.deleteItemAsync('eldercare_user');
  }

  async getUser() {
    const raw = await SecureStore.getItemAsync('eldercare_user');
    return raw ? JSON.parse(raw) : null;
  }

  async setUser(user) {
    await SecureStore.setItemAsync('eldercare_user', JSON.stringify(user));
  }

  async request(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
  };

  try {
    const resp = await fetch(`${API_BASE}${path}`, { ...options, headers });
    if (!resp.ok) {
      const err = await resp.json().catch(() => ({ detail: 'Request failed' }));
      console.log('API Response Error:', JSON.stringify(err), 'Status:', resp.status);
      throw new Error(err.detail || err.message || `HTTP ${resp.status}`);
    }
    return resp.json();
  } catch (error) {
    console.log('API Error:', error.message || JSON.stringify(error));
    console.log('URL:', `${API_BASE}${path}`);
    throw error;
  }
}

  // Auth
  login(email, password) { return this.request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }); }
  register(data) { return this.request('/auth/register', { method: 'POST', body: JSON.stringify(data) }); }
  getMe() { return this.request('/auth/me'); }

  // Patient
  getMyProfile() { return this.request('/patients/me/profile'); }
  updatePatient(id, data) { return this.request(`/patients/${id}`, { method: 'PUT', body: JSON.stringify(data) }); }

  // Medications
  getMyMedications() { return this.request('/medications/me'); }
  logMedication(data) { return this.request('/medications/log', { method: 'POST', body: JSON.stringify(data) }); }

  // Vitals
  getMyVitals(type, days = 7) {
    const qs = type ? `?vital_type=${type}&days=${days}` : `?days=${days}`;
    return this.request(`/vitals/me${qs}`);
  }
  recordVital(data) { return this.request('/vitals/', { method: 'POST', body: JSON.stringify(data) }); }

  // Emergency
  triggerSOS(data) { return this.request('/emergency/sos', { method: 'POST', body: JSON.stringify(data) }); }

  // AI Chat
  chat(data) { return this.request('/ai/chat', { method: 'POST', body: JSON.stringify(data) }); }
  getCognitiveExercise(type) { return this.request(`/ai/cognitive-exercise?exercise_type=${type}`, { method: 'POST' }); }
  submitExercise(data) { return this.request('/ai/cognitive-exercise/submit', { method: 'POST', body: JSON.stringify(data) }); }

  // Journal
  createJournal(data) { return this.request('/journal/', { method: 'POST', body: JSON.stringify(data) }); }
  getMyJournal(limit = 30) { return this.request(`/journal/me?limit=${limit}`); }

  // Appointments
  createAppointment(data) { return this.request('/appointments/', { method: 'POST', body: JSON.stringify(data) }); }
  getMyAppointments() { return this.request('/appointments/me'); }
  getPreVisitSummary(id) { return this.request(`/appointments/${id}/pre-visit-summary`); }

  // Documents
  analyzeDocument(formData) {
    // Note: FormData handles its own boundary for multipart/form-data
    const headers = {
      ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
    };
    return fetch(`${API_BASE}/documents/analyze`, { 
      method: 'POST', 
      headers, 
      body: formData 
    }).then(r => r.json());
  }

  getMyDocuments() { return this.request('/documents/me'); }

  // Nutrition
  logNutrition(data) { return this.request('/nutrition/', { method: 'POST', body: JSON.stringify(data) }); }
  getMyNutrition(days = 7) { return this.request(`/nutrition/me?days=${days}`); }
}

export const mobileApi = new MobileApiClient();
export default mobileApi;
