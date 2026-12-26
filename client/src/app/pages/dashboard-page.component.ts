import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DashboardService } from '../services/dashboard.service';
import { Dashboard } from '../models';

interface RevPoint { x: number; y: number; date: string; total: number; }

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard-page.component.html',
  styleUrl: './dashboard-page.component.css'
})
export class DashboardPageComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);

  readonly data = signal<Dashboard | null>(null);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly hovered = signal<number | null>(null);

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
      { label: 'Pending', value: s.pending, cls: 'c-amber' },
      { label: 'Confirmed', value: s.confirmed, cls: 'c-green' },
      { label: 'Shipped', value: s.shipped, cls: 'c-blue' },
      { label: 'Cancelled', value: s.cancelled, cls: 'c-red' }
    ];
    const max = Math.max(1, ...rows.map((r) => r.value));
    return rows.map((r) => ({ ...r, pct: (r.value / max) * 100 }));
  });

  ngOnInit(): void {
    this.dashboardService.getDashboard().subscribe({
      next: (d) => { this.data.set(d); this.loading.set(false); },
      error: () => { this.loadError.set('Could not reach the API. It runs on a free tier and may take ~50s to wake up — reload in a moment.'); this.loading.set(false); }
    });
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
