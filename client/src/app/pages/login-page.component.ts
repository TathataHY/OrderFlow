import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="login-wrap">
      <div class="card login-card">
        <h2>Sign in</h2>
        <p class="muted small">
          Two demo roles: <code>demo</code> / <code>demo12345</code> (Admin — full access)
          and <code>viewer</code> / <code>viewer12345</code> (read-only).
        </p>

        <label class="field">
          <span>Username</span>
          <input type="text" [(ngModel)]="username" autocomplete="username" (keyup.enter)="submit()" />
        </label>
        <label class="field">
          <span>Password</span>
          <input type="password" [(ngModel)]="password" autocomplete="current-password" (keyup.enter)="submit()" />
        </label>

        <div class="actions">
          <button class="primary" (click)="submit()" [disabled]="loading()">{{ loading() ? 'Signing in…' : 'Sign in' }}</button>
          <button class="link" (click)="useDemo()" [disabled]="loading()">Use demo (Admin)</button>
          <button class="link" (click)="useViewer()" [disabled]="loading()">Use viewer</button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .login-wrap { display: flex; justify-content: center; padding-top: 24px; }
    .login-card { width: 100%; max-width: 380px; }
    .login-card h2 { margin-top: 0; }
    code { background: var(--bg); padding: 1px 6px; border-radius: 5px; color: var(--green); }
    .field { display: flex; flex-direction: column; gap: 5px; margin: 14px 0; }
    .field span { font-size: 12px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.4px; }
    .field input { width: 100%; }
    .actions { display: flex; align-items: center; gap: 12px; margin-top: 6px; }
  `]
})
export class LoginPageComponent {
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  username = '';
  password = '';
  readonly loading = signal(false);

  submit(): void {
    if (!this.username.trim() || !this.password) {
      this.toast.show('Enter username and password.', 'error');
      return;
    }
    this.loading.set(true);
    this.auth.login(this.username.trim(), this.password).subscribe({
      next: (res) => {
        this.toast.show(`Welcome, ${res.username}.`, 'success');
        this.router.navigateByUrl('/');
      },
      error: () => {
        this.toast.show('Invalid username or password.', 'error');
        this.loading.set(false);
      }
    });
  }

  useDemo(): void {
    this.username = 'demo';
    this.password = 'demo12345';
    this.submit();
  }

  useViewer(): void {
    this.username = 'viewer';
    this.password = 'viewer12345';
    this.submit();
  }
}
