import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ThemeContext = createContext(null);

export const THEME_PRESETS = {
  light: {
    mode: 'light',
    background: '#F6F7F9',
    surface: '#FFFFFF',
    surfaceGlass: 'rgba(255,255,255,0.82)',
    header: '#101722',
    primary: '#1557A0',
    accent: '#D71920',
    highlight: '#F4C542',
    text: '#101722',
    muted: '#596270',
    border: '#D9DEE5',
  },
  dark: {
    mode: 'dark',
    background: '#090D14',
    surface: '#151C27',
    surfaceGlass: 'rgba(21,28,39,0.86)',
    header: '#101722',
    primary: '#2D78C8',
    accent: '#EF2B33',
    highlight: '#F4C542',
    text: '#F7F9FC',
    muted: '#AAB4C3',
    border: '#344050',
  },
};

const STORAGE_KEY = 'campusride:theme';
const isHex = (value) => /^#[0-9A-F]{6}$/i.test(value || '');

export function ThemeProvider({ children }) {
  const [mode, setMode] = useState('light');
  const [custom, setCustom] = useState({
    background: '#F6F7F9',
    header: '#101722',
    primary: '#1557A0',
    accent: '#D71920',
  });
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved.mode) setMode(saved.mode);
        if (saved.custom) setCustom(saved.custom);
      }
    }).catch(() => {}).finally(() => setLoaded(true));
  }, []);

  const save = (nextMode, nextCustom = custom) => {
    setMode(nextMode);
    setCustom(nextCustom);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ mode: nextMode, custom: nextCustom })).catch(() => {});
  };

  const theme = useMemo(() => {
    if (mode === 'custom') {
      return {
        mode: 'custom',
        background: isHex(custom.background) ? custom.background : THEME_PRESETS.light.background,
        surface: '#FFFFFF',
        surfaceGlass: 'rgba(255,255,255,0.84)',
        header: isHex(custom.header) ? custom.header : THEME_PRESETS.light.header,
        primary: isHex(custom.primary) ? custom.primary : THEME_PRESETS.light.primary,
        accent: isHex(custom.accent) ? custom.accent : THEME_PRESETS.light.accent,
        highlight: '#F4C542',
        text: '#101722',
        muted: '#596270',
        border: '#D9DEE5',
      };
    }
    return THEME_PRESETS[mode] || THEME_PRESETS.light;
  }, [mode, custom]);

  const value = useMemo(() => ({
    theme,
    mode,
    custom,
    loaded,
    setMode: (next) => save(next),
    setCustom: (next) => save('custom', next),
  }), [theme, mode, custom, loaded]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used inside ThemeProvider');
  return context;
}
