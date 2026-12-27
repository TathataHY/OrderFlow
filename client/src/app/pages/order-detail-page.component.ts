import { Component, OnInit, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { OrderService } from '../services/order.service';
import { CarrierService } from '../services/carrier.service';
import { ShipmentService } from '../services/shipment.service';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';
import { RealtimeService } from '../services/realtime.service';
import { I18nService } from '../services/i18n.service';
import { TranslatePipe } from '../shared/translate.pipe';
import { Carrier, Order, Shipment } from '../models';

@Component({
  selector: 'app-order-detail-page',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslatePipe],
  templateUrl: './order-detail-page.component.html',
  styles: [`
    .back { display: inline-block; margin-bottom: 14px; }
    .detail-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
    .meta { color: var(--muted); font-size: 14px; margin: 4px 0 18px; }
    .totals { display: flex; justify-content: flex-end; margin-top: 10px; font-size: 18px; font-weight: 800; }
    .actions { display: flex; gap: 10px; margin-top: 18px; padding-top: 16px; border-top: 1px solid var(--border); flex-wrap: wrap; align-items: center; }
    .ship-btn { background: transparent; color: var(--chart-blue); border: 1px solid color-mix(in srgb, var(--chart-blue) 40%, transparent); }
    .ship-btn:hover:not(:disabled) { background: color-mix(in srgb, var(--chart-blue) 12%, transparent); }
    .cancel-btn { background: transparent; color: var(--red); border: 1px solid color-mix(in srgb, var(--red) 40%, transparent); }
    .cancel-btn:hover:not(:disabled) { background: color-mix(in srgb, var(--red) 12%, transparent); }
    .carrier-sel { padding: 8px 10px; border-radius: 8px; border: 1px solid var(--border); background: var(--card-2); color: var(--text); font-size: 14px; }
    .ship-box {
      margin-top: 18px; padding: 16px; border-radius: 12px;
      border: 1px solid var(--border); background: var(--card-2);
    }
    .ship-box h3 { margin: 0 0 12px; font-size: 14px; text-transform: uppercase; letter-spacing: .5px; color: var(--muted); }
    .ship-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; justify-content: space-between; }
    .carrier-badge { display: inline-flex; align-items: center; gap: 8px; font-weight: 700; }
    .dot { width: 11px; height: 11px; border-radius: 50%; display: inline-block; }
    .track { font-family: ui-monospace, monospace; font-size: 13px; color: var(--muted); }
    .ship-status { font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: .5px; padding: 3px 9px; border-radius: 999px; }
    .st-intransit { color: var(--chart-blue); background: color-mix(in srgb, var(--chart-blue) 14%, transparent); }
    .st-delivered { color: var(--green); background: color-mix(in srgb, var(--green) 16%, transparent); }
    .st-failed { color: var(--red); background: color-mix(in srgb, var(--red) 14%, transparent); }
    .ship-actions { display: flex; gap: 8px; margin-top: 12px; }
    .deliver-btn { background: transparent; color: var(--green); border: 1px solid color-mix(in srgb, var(--green) 45%, transparent); }
    .deliver-btn:hover:not(:disabled) { background: color-mix(in srgb, var(--green) 12%, transparent); }
    .fail-btn { background: transparent; color: var(--red); border: 1px solid color-mix(in srgb, var(--red) 40%, transparent); }
    .fail-btn:hover:not(:disabled) { background: color-mix(in srgb, var(--red) 12%, transparent); }
  `]
})
export class OrderDetailPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly orderService = inject(OrderService);
  private readonly carrierService = inject(CarrierService);
  private readonly shipmentService = inject(ShipmentService);
  readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly realtime = inject(RealtimeService);
  private readonly i18n = inject(I18nService);

  readonly order = signal<Order | null>(null);
  readonly shipment = signal<Shipment | null>(null);
  readonly carriers = signal<Carrier[]>([]);
  readonly selectedCarrierId = signal<number | null>(null);
  readonly loading = signal(true);
  readonly notFound = signal(false);
  readonly busy = signal(false);

  private orderId = 0;
  private seen = 0;

  constructor() {
    // Live-reload this order when a real-time event touches it.
    effect(() => {
      const n = this.realtime.events();
      if (n === this.seen) return;
      this.seen = n;
      const ev = this.realtime.lastEvent();
      if (ev && ev.orderId === this.orderId && this.orderId > 0) this.load(this.orderId);
    });
  }

  ngOnInit(): void {
    this.orderId = Number(this.route.snapshot.paramMap.get('id'));
    this.seen = this.realtime.events();
    this.carrierService.getCarriers().subscribe({
      next: (cs) => { this.carriers.set(cs); if (cs.length) this.selectedCarrierId.set(cs[0].id); },
      error: () => {}
    });
    this.load(this.orderId);
  }

  private load(id: number): void {
    this.loading.set(true);
    this.notFound.set(false);
    this.orderService.getOrder(id).subscribe({
      next: (o) => {
        this.order.set(o);
        this.loading.set(false);
        if (o.status === 'Shipped' || o.status === 'Delivered') this.loadShipment(id);
        else this.shipment.set(null);
      },
      error: (e) => { this.loading.set(false); if (e?.status === 404) this.notFound.set(true); }
    });
  }

  private loadShipment(orderId: number): void {
    this.shipmentService.getByOrder(orderId).subscribe({
      next: (s) => this.shipment.set(s),
      error: () => this.shipment.set(null)
    });
  }

  statusClass(status: string): string { return 's-' + status.toLowerCase(); }
  shipStatusClass(status: string): string { return 'st-' + status.toLowerCase(); }

  ship(): void {
    const o = this.order(); const carrierId = this.selectedCarrierId();
    if (!o || !carrierId) { this.toast.show(this.i18n.t('toast.pick_carrier'), 'error'); return; }
    this.busy.set(true);
    this.orderService.shipOrder(o.id, carrierId).subscribe({
      next: (res) => { this.order.set(res); this.busy.set(false); this.loadShipment(res.id); this.toast.show(this.i18n.t('toast.order_shipped', { n: res.id }), 'success'); },
      error: (e) => this.err(e, 'toast.could_not_ship')
    });
  }

  cancel(): void {
    const o = this.order(); if (!o) return;
    this.busy.set(true);
    this.orderService.cancelOrder(o.id).subscribe({
      next: (res) => { this.order.set(res); this.busy.set(false); this.toast.show(this.i18n.t('toast.order_cancelled', { n: res.id }), 'success'); },
      error: (e) => this.err(e, 'toast.could_not_cancel')
    });
  }

  deliver(): void {
    const s = this.shipment(); if (!s) return;
    this.busy.set(true);
    this.shipmentService.deliver(s.id).subscribe({
      next: (res) => { this.shipment.set(res); this.busy.set(false); this.load(this.orderId); this.toast.show(this.i18n.t('toast.shipment_delivered', { n: res.trackingNumber }), 'success'); },
      error: (e) => this.err(e, 'toast.could_not_deliver_shipment')
    });
  }

  fail(): void {
    const s = this.shipment(); if (!s) return;
    this.busy.set(true);
    this.shipmentService.fail(s.id).subscribe({
      next: (res) => { this.shipment.set(res); this.busy.set(false); this.toast.show(this.i18n.t('toast.shipment_failed', { n: res.trackingNumber }), 'error'); },
      error: (e) => this.err(e, 'toast.could_not_update_shipment')
    });
  }

  private err(e: any, fallbackKey: string): void {
    this.busy.set(false);
    if (e?.status === 401) { this.auth.logout(); this.toast.show(this.i18n.t('toast.session_expired'), 'error'); return; }
    this.toast.show(e?.error?.errors?.[0] ?? e?.error?.detail ?? this.i18n.t(fallbackKey), 'error');
  }
}
