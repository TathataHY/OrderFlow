import { Component, inject } from '@angular/core';
import { ToastService } from '../services/toast.service';

@Component({
  selector: 'app-toast',
  standalone: true,
  template: `
    @if (toast.toast(); as t) {
      <div class="toast" [class.toast-error]="t.type === 'error'" (click)="toast.dismiss()">
        {{ t.text }}
      </div>
    }
  `,
  styles: [`
    .toast {
      position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%);
      max-width: 90vw; background: var(--green); color: #07140d;
      font-weight: 600; font-size: 14px; padding: 12px 18px; border-radius: 10px;
      box-shadow: 0 8px 24px var(--shadow); cursor: pointer; z-index: 50;
      animation: toast-in 0.25s ease-out;
    }
    .toast-error { background: var(--red); color: #1a0606; }
    @keyframes toast-in {
      from { opacity: 0; transform: translate(-50%, 12px); }
      to { opacity: 1; transform: translate(-50%, 0); }
    }
  `]
})
export class ToastComponent {
  readonly toast = inject(ToastService);
}
