import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';
import { I18nService } from '../services/i18n.service';
import { TranslatePipe } from '../shared/translate.pipe';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [FormsModule, TranslatePipe],
  template: `
    <div class="login-wrap">
      <div class="card login-card">
        <h2>{{ 'login.title' | t }}</h2>
        <p class="muted small" [innerHTML]="'login.sub' | t"></p>

        <label class="field">
          <span>{{ 'login.username' | t }}</span>
          <input type="text" [(ngModel)]="username" autocomplete="username" (keyup.enter)="submit()" />
        </label>
        <label class="field">
          <span>{{ 'login.password' | t }}</span>
          <input type="password" [(ngModel)]="password" autocomplete="current-password" (keyup.enter)="submit()" />
        </label>

        <div class="actions">
          <button class="primary" (click)="submit()" [disabled]="loading()">{{ (loading() ? 'login.signing' : 'login.signin') | t }}</button>
          <button class="link" (click)="useDemo()" [disabled]="loading()">{{ 'login.use_demo' | t }}</button>
          <button class="link" (click)="useViewer()" [disabled]="loading()">{{ 'login.use_viewer' | t }}</button>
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
  private readonly i18n = inject(I18nService);

  username = '';
  password = '';
  readonly loading = signal(false);

  submit(): void {
    if (!this.username.trim() || !this.password) {
      this.toast.show(this.i18n.t('toast.enter_credentials'), 'error');
      return;
    }
    this.loading.set(true);
    this.auth.login(this.username.trim(), this.password).subscribe({
      next: (res) => {
        this.toast.show(this.i18n.t('toast.welcome', { name: res.username }), 'success');
        this.router.navigateByUrl('/');
      },
      error: () => {
        this.toast.show(this.i18n.t('toast.invalid_login'), 'error');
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
