// export interface ThemeConfig {
//   id: string;
//   name: string;
//   bg: string;
//   panel: string;
//   border: string;
//   primaryText: string;
//   badgeColor: string;
//   inputBg: string;
// }

// export const POS_THEMES: ThemeConfig[] = [
//   { id: 'midnight', name: 'Midnight Dark 🌙', bg: 'bg-[#16171d]', panel: 'bg-[#1f2028]', border: 'border-[#2e303a]', primaryText: 'text-[#00d8ff]', badgeColor: 'cyan', inputBg: '#1f2028' },
//   { id: 'emerald', name: 'Clean Emerald 🧼', bg: 'bg-[#0f172a]', panel: 'bg-[#1e293b]', border: 'border-[#334155]', primaryText: 'text-[#10b981]', badgeColor: 'teal', inputBg: '#1e293b' },
//   { id: 'ocean', name: 'Ocean Cyan 💎', bg: 'bg-[#0c4a6e]', panel: 'bg-[#0284c7]', border: 'border-[#38bdf8]', primaryText: 'text-[#e0f2fe]', badgeColor: 'blue', inputBg: '#0284c7' },
//   { id: 'amber', name: 'Cyberpunk Amber 🔥', bg: 'bg-[#1a1105]', panel: 'bg-[#261a0c]', border: 'border-[#402e12]', primaryText: 'text-[#f59e0b]', badgeColor: 'orange', inputBg: '#261a0c' },
//   { id: 'amethyst', name: 'Royal Amethyst 🍇', bg: 'bg-[#1e1b4b]', panel: 'bg-[#312e81]', border: 'border-[#4338ca]', primaryText: 'text-[#a78bfa]', badgeColor: 'grape', inputBg: '#312e81' },
// ];

export type ThemeMode = 'light' | 'dark';

export interface ThemeConfig {
  id: string;
  name: string;
  mode: ThemeMode;           // 🆕 light / dark

  // Backgrounds
  bg: string;                // main background
  panel: string;             // card/paper background
  inputBg: string;           // input background

  // Borders  
  border: string;            // border color

  // Accent
  primaryText: string;       // accent text
  badgeColor: string;        // Mantine color name
  
  // Text
  textPrimary: string;       // 🆕 main text
  textSecondary: string;     // 🆕 secondary text
  textMuted: string;      // muted (disabled, placeholder)

  // Extra
  hoverBg: string;        // hover background
  divider: string;        // divider color
}

// ===== DARK THEMES =====
const DARK_THEMES: ThemeConfig[] = [
  {
    id: 'midnight',
    name: 'Midnight Dark 🌙',
    mode: 'dark',
    bg: 'bg-[#16171d]',
    panel: 'bg-[#1f2028]',
    border: 'border-[#2e303a]',
    primaryText: 'text-[#00d8ff]',
    badgeColor: 'cyan',
    inputBg: '#1f2028',
    textPrimary: 'text-[#f3f4f6]',
    textSecondary: 'text-gray-300',
    textMuted: 'text-gray-500',
    hoverBg: 'hover:bg-[#2e303a]',
    divider: 'border-[#2e303a]',
  },
  {
    id: 'emerald',
    name: 'Clean Emerald 🧼',
    mode: 'dark',
    bg: 'bg-[#0f172a]',
    panel: 'bg-[#1e293b]',
    border: 'border-[#334155]',
    primaryText: 'text-[#10b981]',
    badgeColor: 'teal',
    inputBg: '#1e293b',
    textPrimary: 'text-[#f1f5f9]',
    textSecondary: 'text-slate-300',
    textMuted: 'text-slate-500',
    hoverBg: 'hover:bg-[#334155]',
    divider: 'border-[#334155]',
  },
  {
    id: 'ocean',
    name: 'Ocean Cyan 💎',
    mode: 'dark',
    bg: 'bg-[#0c4a6e]',
    panel: 'bg-[#0284c7]',
    border: 'border-[#38bdf8]',
    primaryText: 'text-[#e0f2fe]',
    badgeColor: 'blue',
    inputBg: '#0284c7',
    textPrimary: 'text-white',
    textSecondary: 'text-sky-100',
    textMuted: 'text-sky-200/60',
    hoverBg: 'hover:bg-[#0369a1]',
    divider: 'border-[#38bdf8]',
  },
  {
    id: 'amber',
    name: 'Cyberpunk Amber 🔥',
    mode: 'dark',
    bg: 'bg-[#1a1105]',
    panel: 'bg-[#261a0c]',
    border: 'border-[#402e12]',
    primaryText: 'text-[#f59e0b]',
    badgeColor: 'orange',
    inputBg: '#261a0c',
    textPrimary: 'text-amber-50',
    textSecondary: 'text-amber-200',
    textMuted: 'text-amber-200/50',
    hoverBg: 'hover:bg-[#402e12]',
    divider: 'border-[#402e12]',
  },
  {
    id: 'amethyst',
    name: 'Royal Amethyst 🍇',
    mode: 'dark',
    bg: 'bg-[#1e1b4b]',
    panel: 'bg-[#312e81]',
    border: 'border-[#4338ca]',
    primaryText: 'text-[#a78bfa]',
    badgeColor: 'grape',
    inputBg: '#312e81',
    textPrimary: 'text-violet-50',
    textSecondary: 'text-violet-200',
    textMuted: 'text-violet-300/60',
    hoverBg: 'hover:bg-[#4338ca]',
    divider: 'border-[#4338ca]',
  },
];

// ===== LIGHT THEMES =====
const LIGHT_THEMES: ThemeConfig[] = [
  {
    id: 'daylight',
    name: 'Daylight ☀️',
    mode: 'light',
    bg: 'bg-[#f8fafc]',
    panel: 'bg-white',
    border: 'border-[#e2e8f0]',
    primaryText: 'text-[#0284c7]',
    badgeColor: 'blue',
    inputBg: '#ffffff',
    textPrimary: 'text-[#0f172a]',      // ← အနက်ရောင်
    textSecondary: 'text-slate-600',    // ← အနက်ရောင် ဖျော့
    textMuted: 'text-slate-400',
    hoverBg: 'hover:bg-[#f1f5f9]',
    divider: 'border-[#e2e8f0]',
  },
  {
    id: 'cream',
    name: 'Warm Cream 🍦',
    mode: 'light',
    bg: 'bg-[#fdf6e3]',
    panel: 'bg-[#fffbeb]',
    border: 'border-[#fde68a]',
    primaryText: 'text-[#b45309]',
    badgeColor: 'orange',
    inputBg: '#fffbeb',
    textPrimary: 'text-[#451a03]',
    textSecondary: 'text-amber-800',
    textMuted: 'text-amber-700/60',
    hoverBg: 'hover:bg-[#fef3c7]',
    divider: 'border-[#fde68a]',
  },
  {
    id: 'mint',
    name: 'Fresh Mint 🌿',
    mode: 'light',
    bg: 'bg-[#f0fdf4]',
    panel: 'bg-white',
    border: 'border-[#bbf7d0]',
    primaryText: 'text-[#059669]',
    badgeColor: 'teal',
    inputBg: '#ffffff',
    textPrimary: 'text-[#064e3b]',
    textSecondary: 'text-emerald-800',
    textMuted: 'text-emerald-600/60',
    hoverBg: 'hover:bg-[#dcfce7]',
    divider: 'border-[#bbf7d0]',
  },
  {
    id: 'rose',
    name: 'Soft Rose 🌸',
    mode: 'light',
    bg: 'bg-[#fdf2f8]',
    panel: 'bg-white',
    border: 'border-[#fbcfe8]',
    primaryText: 'text-[#db2777]',
    badgeColor: 'pink',
    inputBg: '#ffffff',
    textPrimary: 'text-[#500724]',
    textSecondary: 'text-pink-800',
    textMuted: 'text-pink-600/60',
    hoverBg: 'hover:bg-[#fce7f3]',
    divider: 'border-[#fbcfe8]',
  },
  {
    id: 'graphite',
    name: 'Clean Graphite ⚪',
    mode: 'light',
    bg: 'bg-[#f3f4f6]',
    panel: 'bg-white',
    border: 'border-[#d1d5db]',
    primaryText: 'text-[#374151]',
    badgeColor: 'gray',
    inputBg: '#ffffff',
    textPrimary: 'text-[#111827]',
    textSecondary: 'text-gray-700',
    textMuted: 'text-gray-400',
    hoverBg: 'hover:bg-gray-100',
    divider: 'border-[#d1d5db]',
  },
];

// ===== System / Auto =====
export const SYSTEM_THEME_ID = 'system';

// ===== All Themes =====
export const POS_THEMES: ThemeConfig[] = [
  ...LIGHT_THEMES,
  ...DARK_THEMES,
];

// ===== Defaults =====
export const DEFAULT_LIGHT_THEME = LIGHT_THEMES[0];   // Daylight
export const DEFAULT_DARK_THEME = DARK_THEMES[0];     // Midnight

// ===== Helpers =====

/**
 * OS ရဲ့ color scheme ကို ဖတ်သည်
 */
export const getSystemMode = (): ThemeMode => {
  if (typeof window === 'undefined') return 'dark';
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
};

/**
 * Theme ID နဲ့ ကိုက်ညီတဲ့ ThemeConfig ကို ရှာသည်
 */
export const getThemeById = (id: string): ThemeConfig | undefined =>
  POS_THEMES.find((t) => t.id === id);

/**
 * Theme ID (သို့) 'system' ကို ThemeConfig အဖြစ် ပြောင်းသည်
 */
export const resolveTheme = (themeId: string): ThemeConfig => {
  if (themeId === SYSTEM_THEME_ID) {
    const mode = getSystemMode();
    return mode === 'dark' ? DEFAULT_DARK_THEME : DEFAULT_LIGHT_THEME;
  }
  return getThemeById(themeId) ?? DEFAULT_DARK_THEME;
};

/**
 * Theme ကို Light/Dark အလိုက် အုပ်စုဖွဲ့သည်
 */
export const getThemesByMode = (): Record<ThemeMode, ThemeConfig[]> => ({
  light: LIGHT_THEMES,
  dark: DARK_THEMES,
});