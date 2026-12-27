import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { ThemeService } from '../services/theme.service';
import { ToastService } from '../services/toast.service';
import { RealtimeService } from '../services/realtime.service';
import { I18nService } from '../services/i18n.service';
import { TranslatePipe } from './translate.pipe';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, TranslatePipe],
  template: `
    <nav class="nav">
      <div class="nav-top">
        <a class="brand" routerLink="/" (click)="close()">Order<span>Flow</span></a>
        <button class="menu-toggle" type="button" (click)="toggleMenu()"
                [attr.aria-expanded]="menuOpen()" aria-label="Menu" aria-controls="nav-collapse">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
               stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            @if (menuOpen()) {
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            } @else {
              <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" />
            }
          </svg>
        </button>
      </div>

      <div class="nav-collapse" id="nav-collapse" [class.open]="menuOpen()">
      <div class="links" (click)="close()">
        <!-- Sales & inventory core (green accent) -->
        <div class="group sales">
          <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">{{ 'nav.dashboard' | t }}</a>
          <a routerLink="/products" routerLinkActive="active">{{ 'nav.products' | t }}</a>
          <a routerLink="/orders" routerLinkActive="active">{{ 'nav.orders' | t }}</a>
          <a routerLink="/customers" routerLinkActive="active">{{ 'nav.customers' | t }}</a>
        </div>

        <!-- Logistics partner module: a separate rubro plugged into the core (blue accent) -->
        <div class="group logistics" [title]="'nav.logistics_title' | t">
          <span class="group-tag">
            <svg class="tag-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                 stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M10 17h4V5H2v12h3" /><path d="M20 17h2v-3.34a4 4 0 0 0-1.17-2.83L19 9h-5v8h1" />
              <circle cx="7.5" cy="17.5" r="2.5" /><circle cx="17.5" cy="17.5" r="2.5" />
            </svg>
            {{ 'nav.logistics' | t }}
          </span>
          <a routerLink="/shipments" routerLinkActive="active">{{ 'nav.shipments' | t }}</a>
          <a routerLink="/carriers" routerLinkActive="active">{{ 'nav.carriers' | t }}</a>
        </div>
      </div>

      <div class="right">
        <span class="live" [class.on]="realtime.connected()" [title]="realtime.connected() ? ('nav.live_on' | t) : ('nav.live_off' | t)">
          <span class="live-dot"></span>{{ 'nav.live' | t }}
        </span>
        <div class="lang-seg" role="group" aria-label="Language">
          <button type="button" [class.on]="i18n.lang() === 'en'" (click)="i18n.setLang('en')" aria-label="English">EN</button>
          <button type="button" [class.on]="i18n.lang() === 'es'" (click)="i18n.setLang('es')" aria-label="Español">ES</button>
        </div>
        <div class="theme-seg" role="group" aria-label="Theme">
          <button type="button" [class.on]="theme.mode() === 'system'"
            (click)="theme.setMode('system')" [title]="'nav.theme_system' | t" aria-label="System theme">🖥️</button>
          <button type="button" [class.on]="theme.mode() === 'light'"
            (click)="theme.setMode('light')" [title]="'nav.theme_light' | t" aria-label="Light theme">☀️</button>
          <button type="button" [class.on]="theme.mode() === 'dark'"
            (click)="theme.setMode('dark')" [title]="'nav.theme_dark' | t" aria-label="Dark theme">🌙</button>
        </div>
        @if (auth.isAuthenticated()) {
          <span class="who">{{ auth.username() }}</span>
          <button class="link" (click)="logout()">{{ 'nav.logout' | t }}</button>
        } @else {
          <a class="login" routerLink="/login" (click)="close()">{{ 'nav.login' | t }}</a>
        }
      </div>
      </div>
    </nav>
  `,
  styles: [`
    .nav {
      display: flex; align-items: center; gap: 20px;
      padding: 12px 20px; border-bottom: 1px solid var(--border);
      background: var(--card); position: sticky; top: 0; z-index: 20;
    }
    /* On desktop these wrappers collapse (display:contents) so the row lays out
       exactly as before; on mobile they become the hamburger + dropdown. */
    .nav-top, .nav-collapse { display: contents; }
    .menu-toggle {
      display: none; background: transparent; border: none; cursor: pointer;
      color: var(--text); padding: 6px; margin: -6px; border-radius: 8px;
    }
    .menu-toggle:hover { background: var(--card-2); }
    .menu-toggle svg { width: 24px; height: 24px; display: block; }
    .brand { font-size: 20px; font-weight: 800; letter-spacing: -0.5px; text-decoration: none; color: var(--text); }
    .brand span { color: var(--green); }
    .links { display: flex; align-items: center; gap: 10px; margin-left: 8px; flex: 1; flex-wrap: wrap; }
    .group { display: inline-flex; align-items: center; gap: 4px; }
    .links a {
      text-decoration: none; color: var(--muted); font-weight: 600; font-size: 14px;
      padding: 7px 12px; border-radius: 8px;
    }
    .links a:hover { color: var(--text); background: var(--card-2); }
    /* Sales core: green accent */
    .group.sales a.active { color: var(--green); background: color-mix(in srgb, var(--green) 14%, transparent); }
    /* Logistics module: visually "plugged in" — tinted, dashed-bordered, blue accent */
    .group.logistics {
      gap: 2px; padding: 3px 8px 3px 6px; border-radius: 10px;
      background: color-mix(in srgb, var(--chart-blue) 9%, transparent);
      border: 1px dashed color-mix(in srgb, var(--chart-blue) 38%, transparent);
    }
    .group-tag {
      display: inline-flex; align-items: center; gap: 4px;
      font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px;
      color: var(--chart-blue); padding: 0 6px 0 4px; white-space: nowrap; user-select: none;
    }
    .tag-ico { width: 14px; height: 14px; flex: none; }
    .group.logistics a:hover { color: var(--chart-blue); background: color-mix(in srgb, var(--chart-blue) 10%, transparent); }
    .group.logistics a.active { color: var(--chart-blue); background: color-mix(in srgb, var(--chart-blue) 18%, transparent); }
    @media (max-width: 760px) {
      .nav { flex-wrap: wrap; gap: 10px; }
      .nav-top { display: flex; width: 100%; align-items: center; justify-content: space-between; }
      .menu-toggle { display: inline-flex; }
      .nav-collapse {
        display: none; width: 100%; flex-direction: column;
        align-items: stretch; gap: 14px; padding: 4px 0 8px;
      }
      .nav-collapse.open { display: flex; }
      .links { flex-direction: column; align-items: flex-start; gap: 6px; margin-left: 0; width: 100%; }
      .group { flex-wrap: wrap; }
      .group.logistics { align-self: flex-start; }
      .right { flex-wrap: wrap; justify-content: flex-start; gap: 12px; row-gap: 12px; }
    }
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
    .lang-seg {
      display: inline-flex; gap: 2px; padding: 2px;
      background: var(--card-2); border: 1px solid var(--border); border-radius: 9px;
    }
    .lang-seg button {
      background: transparent; border: none; border-radius: 7px;
      padding: 4px 8px; cursor: pointer; font-size: 11px; font-weight: 800; letter-spacing: 0.3px;
      color: var(--muted); opacity: 0.7; transition: opacity .12s ease, background .12s ease, color .12s ease;
    }
    .lang-seg button:hover { opacity: 1; }
    .lang-seg button.on { opacity: 1; color: var(--text); background: var(--card); box-shadow: 0 1px 2px var(--shadow); }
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
  readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastService);

  /** Mobile hamburger menu open state (no effect on desktop layout). */
  readonly menuOpen = signal(false);

  toggleMenu(): void { this.menuOpen.update((v) => !v); }
  close(): void { this.menuOpen.set(false); }

  logout(): void {
    this.close();
    this.auth.logout();
    this.toast.show(this.i18n.t('toast.logged_out'), 'success');
  }
}
