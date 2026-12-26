import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { OrderService } from '../services/order.service';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';
import { Order } from '../models';

@Component({
  selector: 'app-order-detail-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './order-detail-page.component.html',
  styles: [`
    .back { display: inline-block; margin-bottom: 14px; }
    .detail-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
    .meta { color: var(--muted); font-size: 14px; margin: 4px 0 18px; }
    .totals { display: flex; justify-content: flex-end; margin-top: 10px; font-size: 18px; font-weight: 800; }
    .actions { display: flex; gap: 10px; margin-top: 18px; padding-top: 16px; border-top: 1px solid var(--border); }
    .ship-btn { background: transparent; color: var(--chart-blue); border: 1px solid color-mix(in srgb, var(--chart-blue) 40%, transparent); }
    .ship-btn:hover:not(:disabled) { background: color-mix(in srgb, var(--chart-blue) 12%, transparent); }
    .cancel-btn { background: transparent; color: var(--red); border: 1px solid color-mix(in srgb, var(--red) 40%, transparent); }
    .cancel-btn:hover:not(:disabled) { background: color-mix(in srgb, var(--red) 12%, transparent); }
  `]
})
export class OrderDetailPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly orderService = inject(OrderService);
  readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  readonly order = signal<Order | null>(null);
  readonly loading = signal(true);
  readonly notFound = signal(false);
  readonly busy = signal(false);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.load(id);
  }

  private load(id: number): void {
    this.loading.set(true);
    this.notFound.set(false);
    this.orderService.getOrder(id).subscribe({
      next: (o) => { this.order.set(o); this.loading.set(false); },
      error: (e) => { this.loading.set(false); if (e?.status === 404) this.notFound.set(true); }
    });
  }

  statusClass(status: string): string { return 's-' + status.toLowerCase(); }

  ship(): void {
    const o = this.order(); if (!o) return;
    this.busy.set(true);
    this.orderService.shipOrder(o.id).subscribe({
      next: (res) => { this.order.set(res); this.busy.set(false); this.toast.show(`Order #${res.id} marked as shipped.`, 'success'); },
      error: (e) => this.err(e, 'Could not ship the order.')
    });
  }

  cancel(): void {
    const o = this.order(); if (!o) return;
    this.busy.set(true);
    this.orderService.cancelOrder(o.id).subscribe({
      next: (res) => { this.order.set(res); this.busy.set(false); this.toast.show(`Order #${res.id} cancelled — stock restored.`, 'success'); },
      error: (e) => this.err(e, 'Could not cancel the order.')
    });
  }

  private err(e: any, fallback: string): void {
    this.busy.set(false);
    if (e?.status === 401) { this.auth.logout(); this.toast.show('Your session expired. Please log in again.', 'error'); return; }
    this.toast.show(e?.error?.errors?.[0] ?? fallback, 'error');
  }
}
