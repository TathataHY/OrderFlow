import { Injectable, computed, signal } from '@angular/core';

export type ThemeMode = 'system' | 'light' | 'dark';
type Resolved = 'light' | 'dark';
const KEY = 'of_theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly media = window.matchMedia('(prefers-color-scheme: dark)');

  /** What the user picked: system, light or dark. */
  private readonly _mode = signal<ThemeMode>(this.initial());
  readonly mode = this._mode.asReadonly();

  /** What the OS currently reports (only matters when mode === 'system'). */
  private readonly _systemDark = signal<boolean>(this.media.matches);

  /** The theme actually applied to the page: always 'light' or 'dark'. */
  readonly resolved = computed<Resolved>(() =>
    this._mode() === 'system' ? (this._systemDark() ? 'dark' : 'light') : (this._mode() as Resolved)
  );

  constructor() {
    // Keep in sync with OS changes while in 'system' mode.
    this.media.addEventListener('change', (e) => {
      this._systemDark.set(e.matches);
      if (this._mode() === 'system') this.apply();
    });
    this.apply();
  }

  private initial(): ThemeMode {
    const stored = localStorage.getItem(KEY);
    if (stored === 'light' || stored === 'dark' || stored === 'system') return stored;
    return 'system';
  }

  /** Set the mode explicitly (used by the three-option picker). */
  setMode(mode: ThemeMode): void {
    this._mode.set(mode);
    localStorage.setItem(KEY, mode);
    this.apply();
  }

  /** Cycle System → Light → Dark → System (used by the single navbar button). */
  cycle(): void {
    const order: ThemeMode[] = ['system', 'light', 'dark'];
    const next = order[(order.indexOf(this._mode()) + 1) % order.length];
    this.setMode(next);
  }

  private apply(): void {
    document.documentElement.setAttribute('data-theme', this.resolved());
  }
}
