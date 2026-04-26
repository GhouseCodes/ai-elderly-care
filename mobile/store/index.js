/**
 * Zustand store for mobile app state management.
 */
import { create } from 'zustand';
import mobileApi from '../services/api';

export const useAuthStore = create((set) => ({
  user: null,
  token: null,
  isLoading: true,

  init: async () => {
    await mobileApi.init();
    const user = await mobileApi.getUser();
    set({ user, isLoading: false });
  },

  login: async (email, password) => {
    const res = await mobileApi.login(email, password);
    await mobileApi.setToken(res.access_token);
    await mobileApi.setUser(res.user);
    set({ user: res.user, token: res.access_token });
    return res.user;
  },

  register: async (data) => {
    const res = await mobileApi.register(data);
    await mobileApi.setToken(res.access_token);
    await mobileApi.setUser(res.user);
    set({ user: res.user, token: res.access_token });
    return res.user;
  },

  logout: async () => {
    await mobileApi.clearToken();
    set({ user: null, token: null });
  },
}));

export const useSettingsStore = create((set) => ({
  highContrast: false,
  fontScale: 1.0,
  voiceNavEnabled: false,
  language: 'en',

  toggleHighContrast: () => set((s) => ({ highContrast: !s.highContrast })),
  setFontScale: (scale) => set({ fontScale: scale }),
  toggleVoiceNav: () => set((s) => ({ voiceNavEnabled: !s.voiceNavEnabled })),
  setLanguage: (lang) => set({ language: lang }),
}));
