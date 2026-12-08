import { DOCUMENT } from '@angular/common';
import { Inject, Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export type ThemeMode = 'light' | 'dark';

export interface ThemePreset {
  name: string;
  hex: string;
}

export interface ThemeSettings {
  mode: ThemeMode;
  primaryColor: string;
}

const THEME_STORAGE_KEY = 'voie.theme';
const HEX_PATTERN = /^#[0-9a-fA-F]{6}$/;

export const DEFAULT_THEME_SETTINGS: ThemeSettings = {
  mode: 'light',
  primaryColor: '#4f46e5'
};

export const THEME_COLOR_PRESETS: ThemePreset[] = [
  { name: 'Indigo', hex: '#4f46e5' },
  { name: 'Blue', hex: '#2563eb' },
  { name: 'Teal', hex: '#0d9488' },
  { name: 'Emerald', hex: '#059669' },
  { name: 'Violet', hex: '#7c3aed' },
  { name: 'Rose', hex: '#e11d48' },
  { name: 'Amber', hex: '#d97706' }
];

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private readonly themeSubject: BehaviorSubject<ThemeSettings>;
  readonly theme$;

  constructor(@Inject(DOCUMENT) private readonly document: Document) {
    const initial = this.loadStoredTheme();
    this.themeSubject = new BehaviorSubject<ThemeSettings>(initial);
    this.theme$ = this.themeSubject.asObservable();
    this.applyTheme(initial);
  }

  get current(): ThemeSettings {
    return this.themeSubject.value;
  }

  setMode(mode: ThemeMode): void {
    this.updateTheme({ ...this.current, mode });
  }

  toggleMode(): void {
    this.setMode(this.current.mode === 'light' ? 'dark' : 'light');
  }

  setPrimaryColor(color: string): void {
    const normalized = this.normalizeHex(color);
    if (!normalized) {
      return;
    }
    this.updateTheme({ ...this.current, primaryColor: normalized });
  }

  resetTheme(): void {
    this.updateTheme({ ...DEFAULT_THEME_SETTINGS });
  }

  private updateTheme(next: ThemeSettings): void {
    this.themeSubject.next(next);
    this.saveTheme(next);
    this.applyTheme(next);
  }

  private applyTheme(settings: ThemeSettings): void {
    const root = this.document.documentElement;
    if (!root) {
      return;
    }

    root.setAttribute('data-theme', settings.mode);
    root.style.colorScheme = settings.mode;

    const rgb = this.hexToRgb(settings.primaryColor);
    if (!rgb) {
      return;
    }

    const p50 = this.mixHex(rgb, [255, 255, 255], 0.92);
    const p100 = this.mixHex(rgb, [255, 255, 255], 0.84);
    const p200 = this.mixHex(rgb, [255, 255, 255], 0.7);
    const p300 = this.mixHex(rgb, [255, 255, 255], 0.48);
    const p400 = this.mixHex(rgb, [255, 255, 255], 0.28);
    const p500 = this.mixHex(rgb, [255, 255, 255], 0.12);
    const p600 = settings.primaryColor;
    const p700 = this.mixHex(rgb, [0, 0, 0], 0.16);
    const p800 = this.mixHex(rgb, [0, 0, 0], 0.34);
    const p900 = this.mixHex(rgb, [0, 0, 0], 0.5);

    const isDark = settings.mode === 'dark';
    const contrast = this.getContrastTextColor(rgb);
    const softBg = isDark ? `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.16)` : p50;
    const softBorder = isDark ? `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.35)` : p200;
    const softText = isDark ? p300 : p700;

    const vars: Record<string, string> = {
      '--primary-50': p50,
      '--primary-100': p100,
      '--primary-200': p200,
      '--primary-300': p300,
      '--primary-400': p400,
      '--primary-500': p500,
      '--primary-600': p600,
      '--primary-700': p700,
      '--primary-800': p800,
      '--primary-900': p900,
      '--voie-primary': p600,
      '--voie-primary-hover': p700,
      '--voie-primary-contrast': contrast,
      '--voie-primary-soft': softBg,
      '--voie-primary-soft-border': softBorder,
      '--voie-primary-text': softText,
      '--voie-focus-ring': `0 0 0 3px rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${isDark ? 0.28 : 0.16})`,
      '--voie-primary-shadow': `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.24)`
    };

    for (const [key, value] of Object.entries(vars)) {
      root.style.setProperty(key, value);
    }
  }

  private loadStoredTheme(): ThemeSettings {
    try {
      const raw = localStorage.getItem(THEME_STORAGE_KEY);
      if (!raw) {
        return { ...DEFAULT_THEME_SETTINGS };
      }
      const parsed = JSON.parse(raw) as Partial<ThemeSettings>;
      const mode: ThemeMode = parsed.mode === 'dark' ? 'dark' : 'light';
      const primaryColor = this.normalizeHex(parsed.primaryColor) || DEFAULT_THEME_SETTINGS.primaryColor;
      return { mode, primaryColor };
    } catch {
      return { ...DEFAULT_THEME_SETTINGS };
    }
  }

  private saveTheme(settings: ThemeSettings): void {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota / private mode failures
    }
  }

  private normalizeHex(value?: string | null): string | null {
    if (!value) {
      return null;
    }
    const trimmed = value.trim();
    return HEX_PATTERN.test(trimmed) ? trimmed.toLowerCase() : null;
  }

  private hexToRgb(hex: string): [number, number, number] | null {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) {
      return null;
    }
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    return [r, g, b];
  }

  private mixHex(base: [number, number, number], target: [number, number, number], weight: number): string {
    const channel = (idx: number): string => {
      const mixed = Math.round(base[idx] * (1 - weight) + target[idx] * weight);
      return Math.min(255, Math.max(0, mixed)).toString(16).padStart(2, '0');
    };
    return `#${channel(0)}${channel(1)}${channel(2)}`;
  }

  private getContrastTextColor([r, g, b]: [number, number, number]): string {
    const toLinear = (c: number): number => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
    return luminance > 0.45 ? '#0f172a' : '#ffffff';
  }
}
