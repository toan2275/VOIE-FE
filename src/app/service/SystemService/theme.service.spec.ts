import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { DEFAULT_THEME_SETTINGS, ThemeService } from './theme.service';

describe('ThemeService', () => {
  let service: ThemeService;
  let doc: Document;

  beforeEach(() => {
    localStorage.removeItem('voie.theme');
    TestBed.configureTestingModule({});
    service = TestBed.inject(ThemeService);
    doc = TestBed.inject(DOCUMENT);
  });

  afterEach(() => {
    localStorage.removeItem('voie.theme');
    doc.documentElement.removeAttribute('data-theme');
  });

  it('should initialize with light mode and default primary color', () => {
    expect(service.current).toEqual(DEFAULT_THEME_SETTINGS);
    expect(doc.documentElement.getAttribute('data-theme')).toBe('light');
    expect(doc.documentElement.style.getPropertyValue('--voie-primary')).toBe('#4f46e5');
  });

  it('should toggle dark mode and persist to localStorage', () => {
    service.toggleMode();
    expect(service.current.mode).toBe('dark');
    expect(doc.documentElement.getAttribute('data-theme')).toBe('dark');

    const stored = JSON.parse(localStorage.getItem('voie.theme') || '{}');
    expect(stored.mode).toBe('dark');
  });

  it('should apply valid custom primary color and compute contrast text', () => {
    service.setPrimaryColor('#facc15');
    expect(service.current.primaryColor).toBe('#facc15');
    expect(doc.documentElement.style.getPropertyValue('--voie-primary')).toBe('#facc15');
    expect(doc.documentElement.style.getPropertyValue('--voie-primary-contrast')).toBe('#0f172a');

    service.setPrimaryColor('invalid-color');
    expect(service.current.primaryColor).toBe('#facc15');
  });

  it('should reset to default theme settings', () => {
    service.setMode('dark');
    service.setPrimaryColor('#059669');
    service.resetTheme();

    expect(service.current).toEqual(DEFAULT_THEME_SETTINGS);
    expect(doc.documentElement.getAttribute('data-theme')).toBe('light');
  });
});
