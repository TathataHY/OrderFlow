import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslatePipe } from './translate.pipe';

/**
 * Consistent page header that gives each module its own identity:
 * an inline SVG icon (inherits the module accent), a colored accent bar
 * (green = sales "Core", blue = "Logistics partner module") and a matching
 * badge, so the sales↔logistics integration reads visually inside each page.
 * SVG icons (not emoji) keep the look consistent across operating systems.
 * The subtitle is projected so pages can keep dynamic bindings (counts).
 */
@Component({
  selector: 'app-page-header',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  template: `
    <div class="module-head" [class.logistics]="logistics">
      <span class="mh-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
             stroke-linecap="round" stroke-linejoin="round">
          @switch (icon) {
            @case ('dashboard') {
              <path d="M3 3v18h18" /><rect x="7" y="12" width="3" height="6" rx="0.5" />
              <rect x="12" y="8" width="3" height="10" rx="0.5" /><rect x="17" y="5" width="3" height="13" rx="0.5" />
            }
            @case ('products') {
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
              <polyline points="3.3 7 12 12 20.7 7" /><line x1="12" y1="22" x2="12" y2="12" />
            }
            @case ('orders') {
              <rect x="8" y="2" width="8" height="4" rx="1" />
              <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
              <path d="M9 12h6" /><path d="M9 16h4" />
            }
            @case ('customers') {
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
            }
            @case ('shipments') {
              <path d="M10 17h4V5H2v12h3" /><path d="M20 17h2v-3.34a4 4 0 0 0-1.17-2.83L19 9h-5v8h1" />
              <circle cx="7.5" cy="17.5" r="2.5" /><circle cx="17.5" cy="17.5" r="2.5" />
            }
            @case ('carriers') {
              <path d="M22 8.35V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.35a2 2 0 0 1 1.26-1.86l8-3.2a2 2 0 0 1 1.48 0l8 3.2A2 2 0 0 1 22 8.35Z" />
              <path d="M6 18h12" /><path d="M6 14h12" /><path d="M6 10h12" />
            }
          }
        </svg>
      </span>
      <div class="mh-body">
        <div class="mh-title">
          <h1>{{ title }}</h1>
          @if (logistics) {
            <span class="mh-badge partner" [title]="'badge.partner_title' | t">{{ 'badge.partner' | t }}</span>
          } @else {
            <span class="mh-badge core" [title]="'badge.core_title' | t">{{ 'badge.core' | t }}</span>
          }
        </div>
        <p><ng-content></ng-content></p>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; margin-bottom: 20px; }
    .module-head {
      display: flex; align-items: center; gap: 13px;
      padding: 2px 0 2px 14px; border-left: 4px solid var(--green); border-radius: 2px;
    }
    .module-head.logistics { border-left-color: var(--chart-blue); }
    .mh-icon { display: inline-flex; color: var(--green); }
    .module-head.logistics .mh-icon { color: var(--chart-blue); }
    .mh-icon svg { width: 26px; height: 26px; }
    .mh-body { min-width: 0; }
    .mh-title { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .mh-title h1 { margin: 0; font-size: 26px; letter-spacing: -0.5px; }
    .mh-body p { margin: 3px 0 0; color: var(--muted); font-size: 14px; }
    .mh-body p:empty { display: none; }
    .mh-badge {
      display: inline-flex; align-items: center; gap: 6px;
      font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.4px;
      padding: 3px 10px; border-radius: 999px; white-space: nowrap;
    }
    .mh-badge::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
    .mh-badge.partner {
      color: var(--chart-blue);
      background: color-mix(in srgb, var(--chart-blue) 13%, transparent);
      border: 1px dashed color-mix(in srgb, var(--chart-blue) 42%, transparent);
    }
    .mh-badge.core {
      color: var(--green);
      background: color-mix(in srgb, var(--green) 12%, transparent);
      border: 1px solid color-mix(in srgb, var(--green) 32%, transparent);
    }
  `]
})
export class PageHeaderComponent {
  /** Icon key: dashboard | products | orders | customers | shipments | carriers */
  @Input() icon = '';
  @Input() title = '';
  @Input() logistics = false;
}
