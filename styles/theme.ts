import { useColorScheme } from 'react-native';

const colors = {
  primary: '#285C4D',
  primaryDark: '#1D4539',
  accent: '#D99A45',
  background: '#F3F6F4',
  surface: '#FFFFFF',
  text: '#20332D',
  onPrimary: '#FFFFFF',
  onDanger: '#FFFFFF',
  muted: '#75837D',
  border: '#E1E8E3',
  danger: '#B84747',
  softDanger: '#F9EAEA',
  success: '#36785B',
  softGreen: '#E8F2EC',
  softGold: '#FBF2E4',
} as const;

export const lightTheme = {
  colors,
  radius: {
    card: 16,
    control: 11,
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    xxl: 32,
  },
  touchTarget: 44,
} as const;

export const darkTheme = {
  ...lightTheme,
  colors: {
    ...colors,
    primary: '#8AC5A9',
    primaryDark: '#A8D9BF',
    accent: '#F2BE70',
    background: '#101A16',
    surface: '#1A2721',
    text: '#EDF4EF',
    onPrimary: '#102019',
    onDanger: '#301313',
    muted: '#B2C0B8',
    border: '#34443B',
    danger: '#F08B8B',
    softDanger: '#3B2424',
    success: '#8AC5A9',
    softGreen: '#263B30',
    softGold: '#3D3323',
  },
} as const;

export type AppTheme = typeof lightTheme | typeof darkTheme;

export function useAppTheme(): AppTheme {
  return useColorScheme() === 'dark' ? darkTheme : lightTheme;
}

export default lightTheme;
