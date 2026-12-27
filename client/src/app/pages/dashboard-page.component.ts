import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DashboardService } from '../services/dashboard.service';
import { OrderService } from '../services/order.service';
import { RealtimeService } from '../services/realtime.service';
import { PageHeaderComponent } from '../shared/page-header.component';
import { TranslatePipe } from '../shared/translate.pipe';
import { I18nService } from '../services/i18n.service';
import { Dashboard } from '../models';

interface RevPoint { x: number; y: number; date: string; total: number; }

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, PageHeaderComponent, TranslatePipe],
  templateUrl: './dashboard-page.component.html',
  styleUrl: './dashboard-page.component.css'
})
export class DashboardPageComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);
  private readonly orderService = inject(OrderService);
  private readonly realtime = inject(RealtimeService);
  private readonly i18n = inject(I18nService);

  constructor() {
    // Live refresh: reload whenever an order changes anywhere.
    let seen = 0;
    effect(() => {
      const n = this.realtime.events();
      if (n !== seen) { seen = n; if (n > 0) this.reload(); }
    });
  }

  readonly data = signal<Dashboard | null>(null);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly hovered = signal<number | null>(null);

  // Date range (empty = default trailing 14 days / all orders).
  from = '';
  to = '';
  readonly activeRange = signal<{ from: string; to: string } | null>(null);

  // Revenue area/line geometry (single series).
  readonly rev = computed(() => {
    const data = this.data()?.revenueByDay ?? [];
    const W = 720, H = 240, padL = 10, padR = 10, padT = 16, padB = 26;
    const innerW = W - padL - padR, innerH = H - padT - padB;
    const niceMax = this.niceCeil(Math.max(1, ...data.map((d) => d.total)));
    const n = data.length;
    const pts: RevPoint[] = data.map((d, i) => ({
      x: padL + (n <= 1 ? innerW / 2 : (i / (n - 1)) * innerW),
      y: padT + innerH - (d.total / niceMax) * innerH,
      date: d.date,
      total: d.total
    }));
    const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    const baseY = padT + innerH;
    const area = pts.length
      ? `${line} L${pts[pts.length - 1].x.toFixed(1)} ${baseY} L${pts[0].x.toFixed(1)} ${baseY} Z`
      : '';
    const grid = [0, 0.5, 1].map((f) => ({ y: padT + innerH - f * innerH, value: niceMax * f }));
    return { W, H, baseY, pts, line, area, niceMax, grid, colW: n > 0 ? innerW / n : innerW };
  });

  readonly statusBars = computed(() => {
    const s = this.data()?.ordersByStatus;
    if (!s) return [];
    const rows = [
      { label: 'Pending', key: 'status.Pending', value: s.pending, cls: 'c-amber' },
      { label: 'Confirmed', key: 'status.Confirmed', value: s.confirmed, cls: 'c-green' },
      { label: 'Shipped', key: 'status.Shipped', value: s.shipped, cls: 'c-blue' },
      { label: 'Delivered', key: 'status.Delivered', value: s.delivered, cls: 'c-teal' },
      { label: 'Cancelled', key: 'status.Cancelled', value: s.cancelled, cls: 'c-red' }
    ];
    const max = Math.max(1, ...rows.map((r) => r.value));
    return rows.map((r) => ({ ...r, pct: (r.value / max) * 100 }));
  });

  // Shipment pipeline tiles.
  readonly shipmentStats = computed(() => {
    const s = this.data()?.shipments;
    if (!s) return [];
    return [
      { label: 'In transit', key: 'dash.in_transit', value: s.inTransit, cls: 'c-blue' },
      { label: 'Delivered', key: 'dash.delivered', value: s.delivered, cls: 'c-teal' },
      { label: 'Failed', key: 'dash.failed', value: s.failed, cls: 'c-red' }
    ];
  });

  ngOnInit(): void { this.reload(); }

  private reload(): void {
    this.loading.set(true);
    this.loadError.set(null);
    const from = this.from || undefined;
    const to = this.to || undefined;
    this.activeRange.set(from && to ? { from, to } : null);
    this.dashboardService.getDashboard(from, to).subscribe({
      next: (d) => { this.data.set(d); this.loading.set(false); },
      error: () => { this.loadError.set(this.i18n.t('dash.api_error')); this.loading.set(false); }
    });
  }

  applyRange(): void {
    if (this.from && this.to && this.from > this.to) { [this.from, this.to] = [this.to, this.from]; }
    this.reload();
  }

  preset(days: number): void {
    const today = new Date();
    const from = new Date();
    from.setDate(today.getDate() - (days - 1));
    this.to = today.toISOString().slice(0, 10);
    this.from = from.toISOString().slice(0, 10);
    this.reload();
  }

  clearRange(): void { this.from = ''; this.to = ''; this.reload(); }

  downloadCsv(): void {
    const a = document.createElement('a');
    a.href = this.orderService.exportUrl(undefined, this.from || undefined, this.to || undefined);
    a.download = 'orders.csv';
    a.click();
  }

  shortDate(iso: string): string {
    const [, m, d] = iso.split('-');
    return `${m}/${d}`;
  }

  private niceCeil(v: number): number {
    if (v <= 0) return 1;
    const pow = Math.pow(10, Math.floor(Math.log10(v)));
    const n = v / pow;
    const nice = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
    return nice * pow;
  }
}
