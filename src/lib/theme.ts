export interface ThemePreset {
  id: string;
  name: string;
  primary: string;
  primaryDark: string;
  secondary: string;
}

export const THEME_PRESETS: ThemePreset[] = [
  { id: 'classic', name: 'قرمز کلاسیک Spyra', primary: '#E23636', primaryDark: '#8f1111', secondary: '#0047BB' },
  { id: 'ocean', name: 'آبی اقیانوس', primary: '#0047BB', primaryDark: '#003a9c', secondary: '#E23636' },
  { id: 'emerald', name: 'زمردی شبانه', primary: '#059669', primaryDark: '#047857', secondary: '#0047BB' },
  { id: 'gold', name: 'طلایی اسپایدر', primary: '#d97706', primaryDark: '#b45309', secondary: '#0047BB' }
];

export function getThemePreset(id?: string): ThemePreset {
  return THEME_PRESETS.find((t) => t.id === id) || THEME_PRESETS[0];
}

function hexToRgb(hex: string): string {
  const h = hex.replace('#', '');
  const f = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const r = parseInt(f.slice(0, 2), 16);
  const g = parseInt(f.slice(2, 4), 16);
  const b = parseInt(f.slice(4, 6), 16);
  return r + ' ' + g + ' ' + b;
}

export function applyTheme(themeId?: string) {
  const theme = getThemePreset(themeId);
  const root = document.documentElement;
  root.style.setProperty('--spyra-primary', theme.primary);
  root.style.setProperty('--spyra-primary-rgb', hexToRgb(theme.primary));
  root.style.setProperty('--spyra-primary-dark', theme.primaryDark);
  root.style.setProperty('--spyra-secondary', theme.secondary);
  root.style.setProperty('--spyra-secondary-rgb', hexToRgb(theme.secondary));

  let styleEl = document.getElementById('spyra-theme-override') as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = 'spyra-theme-override';
    document.head.appendChild(styleEl);
  }

  const p = 'var(--spyra-primary)';
  const pr = 'var(--spyra-primary-rgb)';
  const s = 'var(--spyra-secondary)';
  const sr = 'var(--spyra-secondary-rgb)';
  const pd = 'var(--spyra-primary-dark)';

  const ops = [5, 8, 10, 12, 15, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 95];
  const lines: string[] = [];

  // Primary solid
  lines.push('[class~="bg-[#E23636]"]{background-color:' + p + '!important}');
  lines.push('[class~="text-[#E23636]"]{color:' + p + '!important}');
  lines.push('[class~="border-[#E23636]"]{border-color:' + p + '!important}');
  lines.push('[class~="ring-[#E23636]"]{--tw-ring-color:' + p + '!important}');
  lines.push('[class~="from-[#E23636]"]{--tw-gradient-from:' + p + '!important}');
  lines.push('[class~="to-[#E23636]"]{--tw-gradient-to:' + p + '!important}');
  lines.push('[class~="via-[#E23636]"]{--tw-gradient-via:' + p + '!important}');
  lines.push('[class~="focus:border-[#E23636]"]:focus{border-color:' + p + '!important}');
  lines.push('[class~="hover:bg-[#E23636]"]:hover{background-color:' + p + '!important}');
  lines.push('[class~="hover:text-[#E23636]"]:hover{color:' + p + '!important}');
  lines.push('[class~="hover:border-[#E23636]"]:hover{border-color:' + p + '!important}');

  // Primary opacity variants
  for (const o of ops) {
    const op = String(o / 100);
    lines.push('[class~="bg-[#E23636]/' + o + '"]{background-color:rgba(' + pr + '/' + op + ')!important}');
    lines.push('[class~="border-[#E23636]/' + o + '"]{border-color:rgba(' + pr + '/' + op + ')!important}');
    lines.push('[class~="text-[#E23636]/' + o + '"]{color:rgba(' + pr + '/' + op + ')!important}');
  }

  // Primary shadows
  for (const o of [20, 25, 30, 35, 40, 60]) {
    lines.push('[class~="shadow-[#E23636]/' + o + '"]{--tw-shadow-color:rgba(' + pr + '/' + (o / 100) + ')!important}');
  }

  // Secondary solid
  lines.push('[class~="bg-[#0047BB]"]{background-color:' + s + '!important}');
  lines.push('[class~="text-[#0047BB]"]{color:' + s + '!important}');
  lines.push('[class~="border-[#0047BB]"]{border-color:' + s + '!important}');
  lines.push('[class~="from-[#0047BB]"]{--tw-gradient-from:' + s + '!important}');
  lines.push('[class~="to-[#0047BB]"]{--tw-gradient-to:' + s + '!important}');
  for (const o of ops) {
    const op = String(o / 100);
    lines.push('[class~="bg-[#0047BB]/' + o + '"]{background-color:rgba(' + sr + '/' + op + ')!important}');
    lines.push('[class~="border-[#0047BB]/' + o + '"]{border-color:rgba(' + sr + '/' + op + ')!important}');
  }

  // Dark-prefixed variants in dark mode
  lines.push('.dark [class*="dark:bg-[#E23636]"]{background-color:' + p + '!important}');
  lines.push('.dark [class*="dark:text-[#E23636]"]{color:' + p + '!important}');
  lines.push('.dark [class*="dark:border-[#E23636]"]{border-color:' + p + '!important}');
  lines.push('.dark [class*="dark:bg-[#0047BB]"]{background-color:' + s + '!important}');
  lines.push('.dark [class*="dark:text-[#0047BB]"]{color:' + s + '!important}');

  // Inline gradients using #E23636
  lines.push('[style*="#E23636"]{background:linear-gradient(135deg,' + p + ' 0%,' + pd + ' 55%,#1f0404 100%)!important}');
  lines.push('[style*="#0047BB"]{background:linear-gradient(135deg,' + s + ' 0%,#001f54 100%)!important}');

lines.push('.bg-primary{background-color:' + p + '!important}');
lines.push('.text-primary{color:' + p + '!important}');
lines.push('.border-primary{border-color:' + p + '!important}');
lines.push('.bg-red-600,.bg-red-500{background-color:' + p + '!important}');
lines.push('.text-red-600,.text-red-500{color:' + p + '!important}');
lines.push('.border-red-600,.border-red-500{border-color:' + p + '!important}');
lines.push('.from-red-600{--tw-gradient-from:' + p + '!important}');
lines.push('.to-red-700{--tw-gradient-to:' + pd + '!important}');
lines.push('.shadow-red-500\\/30,.shadow-red-600\\/30{--tw-shadow-color:rgba(' + pr + '/0.3)!important}');

  styleEl.textContent = lines.join('\n');
}