import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  
  SYSTEM_THEME_ID,
 // DEFAULT_DARK_THEME,
  resolveTheme,
  getSystemMode,
  //getThemeById,
  POS_THEMES,
} from '../config/themes';

 import type { ThemeConfig,ThemeMode, } from "../config/themes";

interface IThemeState {
  /** User ရွေးထားတဲ့ theme ID ('system' လည်း ဖြစ်နိုင်) */
  themeId: string;
  /** လက်ရှိ တကယ်သုံးနေတဲ့ ThemeConfig */
  theme: ThemeConfig;
  /** လက်ရှိ mode (light/dark) */
  mode: ThemeMode;

  /** Theme ပြောင်း */
  setTheme: (themeId: string) => void;
  /** နောက် theme ကို သွား (cycle) */
  nextTheme: () => void;
  /** OS ပြောင်းတဲ့အခါ ခေါ် (internal) */
  syncWithSystem: () => void;
}

export const useThemeStore = create<IThemeState>()(
  persist(
    (set, get) => ({
      themeId: SYSTEM_THEME_ID,
      theme: resolveTheme(SYSTEM_THEME_ID),
      mode: getSystemMode(),

      setTheme: (themeId) => {
        const resolved = resolveTheme(themeId);
        set({
          themeId,
          theme: resolved,
          mode: resolved.mode,
        });
        // Document root မှာ class ထည့် (CSS variable အတွက်)
        applyThemeToDocument(resolved);
      },

      nextTheme: () => {
        const currentIndex = POS_THEMES.findIndex(
          (t) => t.id === get().theme.id,
        );
        const nextIndex = (currentIndex + 1) % POS_THEMES.length;
        get().setTheme(POS_THEMES[nextIndex].id);
      },

      syncWithSystem: () => {
        // 'system' ရွေးထားမှသာ ပြောင်း
        if (get().themeId !== SYSTEM_THEME_ID) return;
        const resolved = resolveTheme(SYSTEM_THEME_ID);
        set({ theme: resolved, mode: resolved.mode });
        applyThemeToDocument(resolved);
      },
    }),
    {
      name: 'pos-theme-storage',
      partialize: (state) => ({ themeId: state.themeId }),
      // Rehydrate ဖြစ်တဲ့အခါ theme ကို ပြန်တွက်
      onRehydrateStorage: () => (state) => {
        if (state) {
          const resolved = resolveTheme(state.themeId);
          state.theme = resolved;
          state.mode = resolved.mode;
          applyThemeToDocument(resolved);
        }
      },
    },
  ),
);

/**
 * Document root မှာ theme class ထည့်
 * (Tailwind dark: variant နဲ့ Mantine color scheme အတွက်)
 */
function applyThemeToDocument(theme: ThemeConfig) {
  if (typeof document === 'undefined') return;

  const root = document.documentElement;

  // Mantine color scheme
  root.setAttribute('data-mantine-color-scheme', theme.mode);

  // Tailwind dark mode (class strategy)
  if (theme.mode === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }

  // Custom CSS variable (optional)
  root.style.setProperty('--theme-primary', theme.inputBg);
}

/**
 * OS preference ပြောင်းတာကို နားထောင်
 */
if (typeof window !== 'undefined') {
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const listener = () => {
    useThemeStore.getState().syncWithSystem();
  };

  // Modern browsers
  if (media.addEventListener) {
    media.addEventListener('change', listener);
  } else {
    // Fallback (older Safari)
    media.addListener(listener);
  }
}