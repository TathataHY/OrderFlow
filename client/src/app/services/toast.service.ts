import { Injectable, signal } from '@angular/core';

export interface Toast { text: string; type: 'success' | 'error'; }

@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly _toast = signal<Toast | null>(null);
  readonly toast = this._toast.asReadonly();
  private timer: ReturnType<typeof setTimeout> | null = null;

  show(text: string, type: 'success' | 'error' = 'success'): void {
    this._toast.set({ text, type });
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this._toast.set(null), type === 'success' ? 3500 : 5000);
  }

  dismiss(): void {
    this._toast.set(null);
    if (this.timer) clearTimeout(this.timer);
  }
}
