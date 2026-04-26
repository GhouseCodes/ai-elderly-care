/**
 * ElderCare AI — Design Tokens for Mobile
 */
export const Colors = {
  dark: { // Now acting as the "Premium High Visibility Light" theme
    background: '#F8F9FA', // Softer premium off-white
    surface: '#FFFFFF',    // Pure white for surface elements
    card: '#FFFFFF',
    cardBorder: '#E9ECEF', 
    text: '#1A1D23',       // Sophisticated deep charcoal
    textSecondary: '#495057',
    textMuted: '#ADB5BD',
    blue: '#0061FF',       // Deep vibrant blue
    cyan: '#00B4D8',
    purple: '#6200EE',
    green: '#2DCE89',
    amber: '#FB6340',
    red: '#F5365C',
    pink: '#E91E63',
    shadow: '#000000',
  },
  highContrast: {
    background: '#000000',
    surface: '#121212',
    card: '#1E1E1E',
    cardBorder: '#FFFFFF',
    text: '#FFFFFF',
    textSecondary: '#E0E0E0',
    textMuted: '#AAAAAA',
    blue: '#2196F3',
    cyan: '#00BCD4',
    purple: '#BB86FC',
    green: '#4CAF50',
    amber: '#FF9800',
    red: '#F44336',
    pink: '#FF4081',
    shadow: '#000000',
  },
};

export const Shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 8,
  },
};

export const Spacing = {
  xs: 6,
  sm: 12,
  md: 20,
  lg: 32,
  xl: 48,
  xxl: 64,
};

export const FontSizes = {
  xs: 14,
  sm: 16,
  md: 20,
  lg: 26,
  xl: 34,
  xxl: 48,
  title: 42,
};

export const BorderRadius = {
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  full: 999,
};

export const TAP_TARGET_SIZE = 56; // Larger tap targets for better elderly UX
