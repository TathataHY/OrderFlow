import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { ThemeService } from '../services/theme.service';
import { ToastService } from '../services/toast.service';
import { RealtimeService } from '../services/realtime.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav class="nav">
      <a class="brand" routerLink="/">Order<span>Flow</span></a>

      <div class="links">
        <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Dashboard</a>
        <a routerLink="/products" routerLinkActive="active">Products</a>
        <a routerLink="/orders" routerLinkActive="active">Orders</a>
        <a routerLink="/shipments" routerLinkActive="active">Shipments</a>
        <a routerLink="/customers" routerLinkActive="active">Customers</a>
        <a routerLink="/carriers" routerLinkActive="active">Carriers</a>
      </div>

      <div class="right">
        <span class="live" [class.on]="realtime.connected()" [title]="realtime.connected() ? 'Real-time connected' : 'Reconnecting…'">
          <span class="live-dot"></span>Live
        </span>
        <div class="theme-seg" role="group" aria-label="Theme">
          <button type="button" [class.on]="theme.mode() === 'system'"
            (click)="theme.setMode('system')" title="Match system" aria-label="System theme">🖥️</button>
          <button type="button" [class.on]="theme.mode() === 'light'"
            (click)="theme.setMode('light')" title="Light" aria-label="Light theme">☀️</button>
          <button type="button" [class.on]="theme.mode() === 'dark'"
            (click)="theme.setMode('dark')" title="Dark" aria-label="Dark theme">🌙</button>
        </div>
        @if (auth.isAuthenticated()) {
          <span class="who">{{ auth.username() }}</span>
          <button class="link" (click)="logout()">Logout</button>
        } @else {
          <a class="login" routerLink="/login">Login</a>
        }
      </div>
    </nav>
  `,
  styles: [`
    .nav {
      display: flex; align-items: center; gap: 20px;
      padding: 12px 20px; border-bottom: 1px solid var(--border);
      background: var(--card); position: sticky; top: 0; z-index: 20;
    }
    .brand { font-size: 20px; font-weight: 800; letter-spacing: -0.5px; text-decoration: none; color: var(--text); }
    .brand span { color: var(--green); }
    .links { display: flex; gap: 4px; margin-left: 8px; flex: 1; flex-wrap: wrap; }
    .links a {
      text-decoration: none; color: var(--muted); font-weight: 600; font-size: 14px;
      padding: 7px 12px; border-radius: 8px;
    }
    .links a:hover { color: var(--text); background: var(--card-2); }
    .links a.active { color: var(--green); background: color-mix(in srgb, var(--green) 14%, transparent); }
    .right { display: flex; align-items: center; gap: 10px; }
    .who { font-size: 14px; color: var(--muted); }
    .who::before { content: '● '; color: var(--green); }
    .theme-seg {
      display: inline-flex; gap: 2px; padding: 2px;
      background: var(--card-2); border: 1px solid var(--border); border-radius: 9px;
    }
    .theme-seg button {
      background: transparent; border: none; border-radius: 7px;
      padding: 4px 8px; cursor: pointer; font-size: 13px; line-height: 1;
      opacity: 0.55; transition: opacity .12s ease, background .12s ease;
    }
    .theme-seg button:hover { opacity: 0.9; }
    .theme-seg button.on {
      opacity: 1; background: var(--card);
      box-shadow: 0 1px 2px var(--shadow);
    }
    .login {
      text-decoration: none; background: var(--green); color: #07140d;
      font-weight: 700; font-size: 14px; padding: 7px 14px; border-radius: 8px;
    }
    .link { background: transparent; border: none; color: var(--green); font-weight: 600; cursor: pointer; font-size: 14px; }
    .live { display: inline-flex; align-items: center; gap: 5px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: var(--muted); }
    .live.on { color: var(--green); }
    .live-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--muted); }
    .live.on .live-dot { background: var(--green); box-shadow: 0 0 0 0 color-mix(in srgb, var(--green) 70%, transparent); animation: pulse 1.8s infinite; }
    @keyframes pulse { 0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--green) 55%, transparent); } 70% { box-shadow: 0 0 0 6px transparent; } 100% { box-shadow: 0 0 0 0 transparent; } }
  `]
})
export class NavbarComponent {
  readonly auth = inject(AuthService);
  readonly theme = inject(ThemeService);
  readonly realtime = inject(RealtimeService);
  private readonly toast = inject(ToastService);

  logout(): void {
    this.auth.logout();
    this.toast.show('Logged out.', 'success');
  }
}
