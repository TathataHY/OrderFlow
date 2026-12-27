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
import { TranslatePipe } from '../shared/translate.pipe';
import { I18nService } from '../services/i18n.service';
import { Carrier, Shipment } from '../models';

interface PageMeta { page: number; totalPages: number; totalCount: number; hasPrevious: boolean; hasNext: boolean; }
const EMPTY_META: PageMeta = { page: 1, totalPages: 1, totalCount: 0, hasPrevious: false, hasNext: false };
const PAGE_SIZE = 10;

@Component({
  selector: 'app-shipments-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, PageHeaderComponent, TranslatePipe],
  template: `
    <app-page-header icon="shipments" [title]="'nav.shipments' | t" [logistics]="true">{{ 'page.shipments.sub' | t:{ count: meta().totalCount } }}</app-page-header>

    <section class="card logi-surface">
      <div class="toolbar">
        <select [ngModel]="statusFilter()" (ngModelChange)="onStatus($event)">
          <option value="">{{ 'filter.all_statuses' | t }}</option>
          <option value="InTransit">{{ 'shipStatus.InTransit' | t }}</option>
          <option value="Delivered">{{ 'shipStatus.Delivered' | t }}</option>
          <option value="Failed">{{ 'shipStatus.Failed' | t }}</option>
        </select>
        <select [ngModel]="carrierFilter()" (ngModelChange)="onCarrier($event)">
          <option [ngValue]="0">{{ 'shipments.all_carriers' | t }}</option>
          @for (c of carriers(); track c.id) { <option [ngValue]="c.id">{{ c.name }}</option> }
        </select>
        <button class="link" (click)="load(meta().page)">↻ {{ 'common.refresh' | t }}</button>
      </div>

      @if (loadError()) { <p class="muted">{{ loadError() }}</p> }

      <table>
        <thead>
          <tr><th>{{ 'col.tracking' | t }}</th><th>{{ 'col.carrier' | t }}</th><th>{{ 'col.order' | t }}</th><th>{{ 'col.customer' | t }}</th><th>{{ 'col.status' | t }}</th><th>{{ 'col.date' | t }}</th>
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
              <td><span class="status" [class]="'status ' + shipStatusClass(s.status)">{{ ('shipStatus.' + s.status) | t }}</span></td>
              <td class="muted">{{ (s.deliveredAtUtc ?? s.createdAtUtc) | date:'mediumDate' }}</td>
              @if (auth.isAdmin()) {
                <td class="row-actions">
                  @if (s.status === 'InTransit') {
                    <button class="link deliver" (click)="deliver(s)" [disabled]="busyId() === s.id">{{ 'shipments.deliver' | t }}</button>
                    <button class="link fail" (click)="fail(s)" [disabled]="busyId() === s.id">{{ 'shipments.fail' | t }}</button>
                  }
                </td>
              }
            </tr>
          }
          @if (!shipments().length && !loadError()) {
            <tr><td [attr.colspan]="auth.isAdmin() ? 7 : 6" class="muted" style="text-align:center; padding:22px;">{{ 'shipments.none' | t }}</td></tr>
          }
        </tbody>
      </table>

      @if (meta().totalPages > 1) {
        <div class="pager">
          <button class="ghost" (click)="goto(-1)" [disabled]="!meta().hasPrevious">{{ 'common.prev' | t }}</button>
          <span class="muted">{{ 'common.page_of' | t:{ page: meta().page, total: meta().totalPages } }}</span>
          <button class="ghost" (click)="goto(1)" [disabled]="!meta().hasNext">{{ 'common.next' | t }}</button>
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
  private readonly i18n = inject(I18nService);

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
      error: () => this.loadError.set(this.i18n.t('api.unreachable'))
    });
  }

  onStatus(v: string): void { this.statusFilter.set(v); this.load(1); }
  onCarrier(v: number): void { this.carrierFilter.set(v); this.load(1); }
  goto(delta: number): void { const n = this.meta().page + delta; if (n >= 1 && n <= this.meta().totalPages) this.load(n); }

  shipStatusClass(status: string): string { return 'st-' + status.toLowerCase(); }

  deliver(s: Shipment): void {
    this.busyId.set(s.id);
    this.shipmentService.deliver(s.id).subscribe({
      next: () => { this.busyId.set(null); this.toast.show(this.i18n.t('toast.shipment_delivered', { n: s.trackingNumber }), 'success'); this.load(this.meta().page); },
      error: (e) => this.err(e, 'toast.could_not_deliver')
    });
  }

  fail(s: Shipment): void {
    this.busyId.set(s.id);
    this.shipmentService.fail(s.id).subscribe({
      next: () => { this.busyId.set(null); this.toast.show(this.i18n.t('toast.shipment_failed', { n: s.trackingNumber }), 'error'); this.load(this.meta().page); },
      error: (e) => this.err(e, 'toast.could_not_update_shipment')
    });
  }

  private err(e: any, fallbackKey: string): void {
    this.busyId.set(null);
    if (e?.status === 401) { this.auth.logout(); this.toast.show(this.i18n.t('toast.session_expired'), 'error'); return; }
    this.toast.show(e?.error?.errors?.[0] ?? e?.error?.detail ?? this.i18n.t(fallbackKey), 'error');
  }
}
