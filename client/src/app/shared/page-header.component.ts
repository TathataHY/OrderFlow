import { Component, Input } from '@angular/core';

/**
 * Consistent page header that gives each module its own identity:
 * an icon, a colored accent bar (green = sales core, blue = logistics),
 * and — for the logistics module — a "partner module" badge, so the
 * sales↔logistics integration reads visually inside each page too.
 * The subtitle is projected so pages can keep dynamic bindings (counts).
 */
@Component({
  selector: 'app-page-header',
  standalone: true,
  template: `
    <div class="module-head" [class.logistics]="logistics">
      <span class="mh-icon" aria-hidden="true">{{ icon }}</span>
      <div class="mh-body">
        <div class="mh-title">
          <h1>{{ title }}</h1>
          @if (logistics) {
            <span class="mh-badge" title="Logistics partner module, integrated with the sales system">🔌 Partner module</span>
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
    .mh-icon { font-size: 26px; line-height: 1; }
    .mh-body { min-width: 0; }
    .mh-title { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .mh-title h1 { margin: 0; font-size: 26px; letter-spacing: -0.5px; }
    .mh-body p { margin: 3px 0 0; color: var(--muted); font-size: 14px; }
    .mh-body p:empty { display: none; }
    .mh-badge {
      font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.4px;
      padding: 3px 10px; border-radius: 999px; white-space: nowrap;
      color: var(--chart-blue);
      background: color-mix(in srgb, var(--chart-blue) 13%, transparent);
      border: 1px dashed color-mix(in srgb, var(--chart-blue) 42%, transparent);
    }
  `]
})
export class PageHeaderComponent {
  @Input() icon = '';
  @Input() title = '';
  @Input() logistics = false;
}
