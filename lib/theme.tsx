import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Appearance, StyleSheet, type ViewStyle } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type ThemeMode = 'day' | 'night';

export type Palette = {
  bg: string;            // screen background
  card: string;          // cards and sheets
  bar: string;           // top header and bottom tab bar
  border: string;        // hairlines and card borders
  text: string;          // main text
  textSecondary: string; // supporting text
  textMuted: string;     // captions, section labels
  textFaint: string;     // disabled, placeholders
  accent: string;        // amber fills (buttons, borders, active tab icon)
  accentText: string;    // amber used as text on the screen background
  onAccent: string;      // text on an amber fill
  danger: string;
  success: string;
  warning: string;
  overlay: string;       // modal backdrop
  cardHi: string;        // highlighted card (Truck folder)
  warnBg: string;        // warning-tinted card (pre-trip not done)
  field: string;         // text input background
  cardFx: ViewStyle;     // soft shadow under cards (day only)
};

export const night: Palette = {
  bg: '#0B0F14',
  card: '#1F2937',
  bar: '#1F2937',
  border: '#374151',
  text: '#FFFFFF',
  textSecondary: '#9CA3AF',
  textMuted: '#6B7280',
  textFaint: '#4B5563',
  accent: '#F59E0B',
  accentText: '#F59E0B',
  onAccent: '#0B0F14',
  danger: '#EF4444',
  success: '#10B981',
  warning: '#EAB308',
  overlay: '#000000AA',
  cardHi: '#2A3649',
  warnBg: '#2B2610',
  field: '#111827',
  cardFx: {},
};

// Day A: gray background, snow-white cards, light-gray header and tab bar.
export const day: Palette = {
  bg: '#E3E6EB',
  card: '#FFFFFF',
  bar: '#F3F4F6',
  border: '#E5E7EB',
  text: '#111827',
  textSecondary: '#6B7280',
  textMuted: '#6B7280',
  textFaint: '#9CA3AF',
  accent: '#F59E0B',
  accentText: '#B45309',
  onAccent: '#111827',
  danger: '#DC2626',
  success: '#059669',
  warning: '#B45309',
  overlay: '#00000066',
  cardHi: '#FFFFFF',
  warnBg: '#FFFFFF',
  field: '#FFFFFF',
  cardFx: { shadowColor: '#000000', shadowOpacity: 0.07, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
};

const KEY = 'ark_theme_mode';
// Until the driver picks one, keep what the app has always looked like.
const DEFAULT_MODE: ThemeMode = 'night';

type Ctx = { c: Palette; mode: ThemeMode; setMode: (m: ThemeMode) => void };

const ThemeContext = createContext<Ctx>({ c: night, mode: DEFAULT_MODE, setMode: () => {} });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(DEFAULT_MODE);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => { if (v === 'day' || v === 'night') setModeState(v); })
      .catch(() => {});
  }, []);

  const setMode = (m: ThemeMode) => {
    setModeState(m);
    AsyncStorage.setItem(KEY, m).catch(() => {});
  };

  // Keep the system UI (keyboard, alerts, Apple Maps tiles) in step with the chosen mode.
  useEffect(() => {
    try { Appearance.setColorScheme(mode === 'day' ? 'light' : 'dark'); } catch {}
  }, [mode]);

  const value = useMemo<Ctx>(
    () => ({ c: mode === 'day' ? day : night, mode, setMode }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mode],
  );

  return (
    <ThemeContext.Provider value={value}>
      <StatusBar style={mode === 'day' ? 'dark' : 'light'} />
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

/** Like StyleSheet.create, but the styles are rebuilt when the palette changes. */
export function makeStyles<T extends StyleSheet.NamedStyles<T> | StyleSheet.NamedStyles<any>>(
  build: (c: Palette) => T,
) {
  return function useStyles(): T {
    const { c } = useTheme();
    return useMemo(() => StyleSheet.create(build(c)), [c]);
  };
}
