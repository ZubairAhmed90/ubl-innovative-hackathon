import { Platform, type ViewStyle } from 'react-native';

export const theme = {
  colors: {
    navy: '#1a4a8a',
    navyDeep: '#143a6e',
    blue: '#2e86d6',
    sky: '#4fb8e8',
    teal: '#3fc9b0',
    gold: '#f4b740',
    red: '#e63946',
    success: '#2ecc71',
    textPrimary: '#2b2b2b',
    textSecondary: '#6b6b6b',
    textMuted: '#9a9a9a',
    background: '#f6f8fb',
    surface: '#ffffff',
    border: '#e8ecf1',
    softBlue: '#eaf3fc',
    softTeal: '#e8f8f4',
    softGray: '#f1f3f6',
    overlay: 'rgba(0,0,0,0.25)',
  },
  spacing: {
    4: 4,
    8: 8,
    12: 12,
    16: 16,
    20: 20,
    24: 24,
    28: 28,
    32: 32,
  },
  radius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    pill: 999,
  },
  typography: {
    title: {
      fontSize: 20,
      fontWeight: '700' as const,
      color: '#2b2b2b',
    },
    subtitle: {
      fontSize: 15,
      fontWeight: '500' as const,
      color: '#6b6b6b',
    },
    body: {
      fontSize: 14,
      fontWeight: '400' as const,
      color: '#2b2b2b',
    },
    caption: {
      fontSize: 12,
      fontWeight: '400' as const,
      color: '#9a9a9a',
    },
  },
  shadow: {
    card: Platform.select<ViewStyle>({
      ios: {
        shadowColor: '#1a4a8a',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06,
        shadowRadius: 12,
      },
      android: { elevation: 2 },
      default: {},
    })!,
    navy: Platform.select<ViewStyle>({
      ios: {
        shadowColor: '#1a4a8a',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.28,
        shadowRadius: 16,
      },
      android: { elevation: 6 },
      default: {},
    })!,
  },
};

export type Theme = typeof theme;

/** Karachi center — used when GPS is denied so demo distances still look real */
export const DEMO_COORDS = { lat: 24.8605, lng: 67.0092 };
