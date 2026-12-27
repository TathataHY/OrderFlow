import { Injectable, signal } from '@angular/core';
import { Lang, TRANSLATIONS } from '../i18n/translations';

const STORAGE_KEY = 'orderflow.lang';

/**
 * Lightweight, signal-based i18n. No external dependency: the current language
 * is a signal, so the (impure) `t` pipe re-resolves every change-detection pass
 * and the UI switches instantly. The choice is persisted in localStorage.
 */
@Injectable({ providedIn: 'root' })
export class I18nService {
  readonly lang = signal<Lang>(this.initialLang());

  constructor() {
    try { document.documentElement.lang = this.lang(); } catch { /* SSR / no DOM */ }
  }

  setLang(lang: Lang): void {
    this.lang.set(lang);
    try { localStorage.setItem(STORAGE_KEY, lang); } catch { /* storage blocked */ }
    try { document.documentElement.lang = lang; } catch { /* no DOM */ }
  }

  /** Resolve a key for the current language, with `{param}` interpolation. */
  t(key: string, params?: Record<string, string | number>): string {
    const dict = TRANSLATIONS[this.lang()] ?? TRANSLATIONS.en;
    let value = dict[key] ?? TRANSLATIONS.en[key] ?? key;
    if (params) {
      for (const [name, val] of Object.entries(params)) {
        value = value.split(`{${name}}`).join(String(val));
      }
    }
    return value;
  }

  private initialLang(): Lang {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'en' || saved === 'es') return saved;
    } catch { /* storage blocked */ }
    try {
      if (navigator.language?.toLowerCase().startsWith('es')) return 'es';
    } catch { /* no navigator */ }
    return 'en';
  }
}
