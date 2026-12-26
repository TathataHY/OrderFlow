import { Component, OnInit, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ShipmentService } from '../services/shipment.service';
import { CarrierService } from '../services/carrier.service';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';
import { RealtimeService } from '../services/realtime.service';
import { PageHeaderComponent } from '../shared/page-header.component';
import { Carrier, Shipment } from '../models';

interface PageMeta { page: number; totalPages: number; totalCount: number; hasPrevious: boolean; hasNext: boolean; }
const EMPTY_META: PageMeta = { page: 1, totalPages: 1, totalCount: 0, hasPrevious: false, hasNext: false };
const PAGE_SIZE = 10;

@Component({
  selector: 'app-shipments-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, PageHeaderComponent],
  template: `
    <app-page-header icon="shipments" title="Shipments" [logistics]="true">Deliveries handled by carrier partners &middot; {{ meta().totalCount }} shipments</app-page-header>

    <section class="card logi-surface">
      <div class="toolbar">
        <select [ngModel]="statusFilter()" (ngModelChange)="onStatus($event)">
          <option value="">All statuses</option>
          <option value="InTransit">In transit</option>
          <option value="Delivered">Delivered</option>
          <option value="Failed">Failed</option>
        </select>
        <select [ngModel]="carrierFilter()" (ngModelChange)="onCarrier($event)">
          <option [ngValue]="0">All carriers</option>
          @for (c of carriers(); track c.id) { <option [ngValue]="c.id">{{ c.name }}</option> }
        </select>
        <button class="link" (click)="load(meta().page)">↻ Refresh</button>
      </div>

      @if (loadError()) { <p class="muted">{{ loadError() }}</p> }

      <table>
        <thead>
          <tr><th>Tracking</th><th>Carrier</th><th>Order</th><th>Customer</th><th>Status</th><th>Date</th>
            @if (auth.isAdmin()) { <th></th> }
          </tr>
        </thead>
        <tbody>
          @for (s of shipments(); track s.id) {
            <tr>
              <td class="track">{{ s.trackingNumber }}</td>
              <td><span class="badge"><span class="dot" [style.background]="s.carrierColor"></span>{{ s.carrierName }}</span></td>
              <td><a class="link" [routerLink]="['/orders', s.orderId]">#{{ s.orderId }}</a></td>
              <td>{{ s.customerName }}</td>
              <td><span class="status" [class]="'status ' + shipStatusClass(s.status)">{{ label(s.status) }}</span></td>
              <td class="muted">{{ (s.deliveredAtUtc ?? s.createdAtUtc) | date:'mediumDate' }}</td>
              @if (auth.isAdmin()) {
                <td class="row-actions">
                  @if (s.status === 'InTransit') {
                    <button class="link deliver" (click)="deliver(s)" [disabled]="busyId() === s.id">Deliver</button>
                    <button class="link fail" (click)="fail(s)" [disabled]="busyId() === s.id">Fail</button>
                  }
                </td>
              }
            </tr>
          }
          @if (!shipments().length && !loadError()) {
            <tr><td [attr.colspan]="auth.isAdmin() ? 7 : 6" class="muted" style="text-align:center; padding:22px;">No shipments yet. Ship a confirmed order to create one.</td></tr>
          }
        </tbody>
      </table>

      @if (meta().totalPages > 1) {
        <div class="pager">
          <button class="ghost" (click)="goto(-1)" [disabled]="!meta().hasPrevious">‹ Prev</button>
          <span class="muted">Page {{ meta().page }} of {{ meta().totalPages }}</span>
          <button class="ghost" (click)="goto(1)" [disabled]="!meta().hasNext">Next ›</button>
        </div>
      }
    </section>
  `,
  styles: [`
    .toolbar { display: flex; gap: 10px; margin-bottom: 14px; flex-wrap: wrap; align-items: center; }
    .track { font-family: ui-monospace, monospace; font-size: 13px; }
    .badge { display: inline-flex; align-items: center; gap: 7px; font-weight: 700; }
    .dot { width: 11px; height: 11px; border-radius: 50%; display: inline-block; }
    .status.st-intransit { color: var(--chart-blue); background: color-mix(in srgb, var(--chart-blue) 16%, transparent); }
    .status.st-delivered { color: var(--green); background: color-mix(in srgb, var(--green) 18%, transparent); }
    .status.st-failed { color: var(--red); background: color-mix(in srgb, var(--red) 16%, transparent); }
    .row-actions { display: flex; gap: 6px; justify-content: flex-end; }
    .deliver { color: var(--green); }
    .fail { color: var(--red); }
    .pager { display: flex; align-items: center; justify-content: center; gap: 14px; margin-top: 16px; }
    .ghost { background: transparent; color: var(--muted); border: 1px solid var(--border); }
  `]
})
export class ShipmentsPageComponent implements OnInit {
  private readonly shipmentService = inject(ShipmentService);
  private readonly carrierService = inject(CarrierService);
  readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly realtime = inject(RealtimeService);

  readonly shipments = signal<Shipment[]>([]);
  readonly carriers = signal<Carrier[]>([]);
  readonly meta = signal<PageMeta>(EMPTY_META);
  readonly loadError = signal<string | null>(null);
  readonly statusFilter = signal('');
  readonly carrierFilter = signal(0);
  readonly busyId = signal<number | null>(null);

  constructor() {
    let seen = 0;
    effect(() => {
      const n = this.realtime.events();
      if (n !== seen) { seen = n; if (n > 0) this.load(this.meta().page); }
    });
  }

  ngOnInit(): void {
    this.carrierService.getCarriers().subscribe({ next: (cs) => this.carriers.set(cs), error: () => {} });
    this.load(1);
  }

  load(page: number): void {
    this.loadError.set(null);
    const carrier = this.carrierFilter() || undefined;
    this.shipmentService.getShipments(page, PAGE_SIZE, this.statusFilter(), carrier).subscribe({
      next: (res) => {
        this.shipments.set(res.items);
        this.meta.set({ page: res.page, totalPages: res.totalPages, totalCount: res.totalCount, hasPrevious: res.hasPrevious, hasNext: res.hasNext });
      },
      error: () => this.loadError.set('Could not reach the API (free tier may be waking up). Try Refresh.')
    });
  }

  onStatus(v: string): void { this.statusFilter.set(v); this.load(1); }
  onCarrier(v: number): void { this.carrierFilter.set(v); this.load(1); }
  goto(delta: number): void { const n = this.meta().page + delta; if (n >= 1 && n <= this.meta().totalPages) this.load(n); }

  shipStatusClass(status: string): string { return 'st-' + status.toLowerCase(); }
  label(status: string): string { return status === 'InTransit' ? 'In transit' : status; }

  deliver(s: Shipment): void {
    this.busyId.set(s.id);
    this.shipmentService.deliver(s.id).subscribe({
      next: () => { this.busyId.set(null); this.toast.show(`Shipment ${s.trackingNumber} delivered.`, 'success'); this.load(this.meta().page); },
      error: (e) => this.err(e, 'Could not mark delivered.')
    });
  }

  fail(s: Shipment): void {
    this.busyId.set(s.id);
    this.shipmentService.fail(s.id).subscribe({
      next: () => { this.busyId.set(null); this.toast.show(`Shipment ${s.trackingNumber} marked failed.`, 'error'); this.load(this.meta().page); },
      error: (e) => this.err(e, 'Could not update shipment.')
    });
  }

  private err(e: any, fallback: string): void {
    this.busyId.set(null);
    if (e?.status === 401) { this.auth.logout(); this.toast.show('Your session expired. Please log in again.', 'error'); return; }
    this.toast.show(e?.error?.errors?.[0] ?? e?.error?.detail ?? fallback, 'error');
  }
}
