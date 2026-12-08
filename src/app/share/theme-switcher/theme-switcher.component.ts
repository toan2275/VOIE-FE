import { Component, ElementRef, HostListener, OnDestroy, OnInit } from '@angular/core';
import { Subject, takeUntil } from 'rxjs';
import {
  THEME_COLOR_PRESETS,
  ThemeMode,
  ThemePreset,
  ThemeService
} from '../../service/SystemService/theme.service';

@Component({
  selector: 'app-theme-switcher',
  templateUrl: './theme-switcher.component.html',
  styleUrls: ['./theme-switcher.component.css']
})
export class ThemeSwitcherComponent implements OnInit, OnDestroy {
  readonly presets: ThemePreset[] = THEME_COLOR_PRESETS;

  mode: ThemeMode = 'light';
  primaryColor = '#4f46e5';
  pickerOpen = false;

  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly themeService: ThemeService,
    private readonly elementRef: ElementRef<HTMLElement>
  ) {}

  ngOnInit(): void {
    this.themeService.theme$
      .pipe(takeUntil(this.destroy$))
      .subscribe((settings) => {
        this.mode = settings.mode;
        this.primaryColor = settings.primaryColor;
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.pickerOpen && !this.elementRef.nativeElement.contains(event.target as Node)) {
      this.pickerOpen = false;
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    this.pickerOpen = false;
  }

  toggleMode(): void {
    this.themeService.toggleMode();
  }

  togglePicker(): void {
    this.pickerOpen = !this.pickerOpen;
  }

  selectColor(hex: string): void {
    this.themeService.setPrimaryColor(hex);
  }

  onColorInput(event: Event): void {
    const input = event.target as HTMLInputElement | null;
    if (input?.value) {
      this.themeService.setPrimaryColor(input.value);
    }
  }

  resetDefault(): void {
    this.themeService.resetTheme();
  }
}
