import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CarrierService } from '../services/carrier.service';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';
import { PageHeaderComponent } from '../shared/page-header.component';
import { Carrier, SaveCarrier } from '../models';

@Component({
  selector: 'app-carriers-page',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeaderComponent],
  template: `
    <div class="head">
      <app-page-header icon="carriers" title="Carriers" [logistics]="true" style="margin-bottom:0">Transport partners that deliver shipped orders.</app-page-header>
      @if (auth.isAdmin()) {
        <button (click)="openAdd()">+ New carrier</button>
      }
    </div>

    @if (showForm()) {
      <section class="carrier-form">
        <h3>{{ editingId() === null ? 'New carrier' : 'Edit carrier' }}</h3>
        <div class="form-row">
          <input [(ngModel)]="fName" placeholder="Name (e.g. Andes Express)" />
          <input [(ngModel)]="fCode" placeholder="Code (e.g. ANDEX)" maxlength="20" style="max-width:160px;" />
          <label class="color-pick">
            <input type="color" [(ngModel)]="fColor" />
            <span class="muted">Brand color</span>
          </label>
        </div>
        <div class="form-actions">
          <button (click)="save()" [disabled]="saving()">{{ saving() ? 'Saving…' : 'Save' }}</button>
          <button class="ghost" (click)="cancelForm()" [disabled]="saving()">Cancel</button>
        </div>
      </section>
    }

    @if (loading()) {
      <div class="loading"><span class="spinner"></span><span class="muted">Loading carriers…</span></div>
    } @else if (loadError()) {
      <section class="card"><p class="muted">{{ loadError() }}</p>
        <button class="ghost" (click)="load()">Refresh</button></section>
    } @else {
      <section class="card logi-surface">
        <div class="grid">
          @for (c of carriers(); track c.id) {
            <div class="carrier-card">
              <div class="row">
                <span class="badge"><span class="dot" [style.background]="c.color"></span>{{ c.name }}</span>
                @if (auth.isAdmin()) { <button class="link" (click)="openEdit(c)">Edit</button> }
              </div>
              <div class="code">{{ c.code }}</div>
              <div class="active">
                <span class="pill" [class.on]="c.activeShipments > 0">{{ c.activeShipments }}</span>
                in transit
              </div>
            </div>
          }
          @if (!carriers().length) { <p class="muted">No carriers yet.</p> }
        </div>
      </section>
    }
  `,
  styles: [`
    .head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; }
    .carrier-form { background: var(--card-2); border: 1px solid var(--border); border-radius: 10px; padding: 14px; margin-bottom: 14px; }
    .carrier-form h3 { margin: 0 0 10px; }
    .form-row { display: flex; gap: 10px; margin-bottom: 10px; flex-wrap: wrap; align-items: center; }
    .form-row > input[type=text], .form-row > input:not([type]) { flex: 1; min-width: 160px; }
    .color-pick { display: inline-flex; align-items: center; gap: 8px; }
    .color-pick input[type=color] { width: 42px; height: 34px; border: 1px solid var(--border); border-radius: 8px; background: var(--card); padding: 2px; cursor: pointer; }
    .form-actions { display: flex; gap: 10px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px; }
    .carrier-card { border: 1px solid var(--border); border-radius: 12px; padding: 14px; background: var(--card-2); }
    .carrier-card .row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .badge { display: inline-flex; align-items: center; gap: 8px; font-weight: 800; }
    .dot { width: 12px; height: 12px; border-radius: 50%; display: inline-block; }
    .code { font-family: ui-monospace, monospace; font-size: 13px; color: var(--muted); margin: 6px 0 12px; }
    .active { font-size: 13px; color: var(--muted); display: flex; align-items: center; gap: 6px; }
    .pill { display: inline-flex; min-width: 22px; justify-content: center; padding: 1px 7px; border-radius: 999px; font-weight: 800; background: var(--card); border: 1px solid var(--border); color: var(--muted); }
    .pill.on { color: var(--chart-blue); border-color: color-mix(in srgb, var(--chart-blue) 40%, transparent); background: color-mix(in srgb, var(--chart-blue) 12%, transparent); }
    .link { background: transparent; border: none; color: var(--green); font-weight: 600; cursor: pointer; font-size: 13px; padding: 0; }
    .ghost { background: transparent; color: var(--muted); border: 1px solid var(--border); }
  `]
})
export class CarriersPageComponent implements OnInit {
  private readonly carrierService = inject(CarrierService);
  readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  readonly carriers = signal<Carrier[]>([]);
  readonly loading = signal(false);
  readonly loadError = signal<string | null>(null);

  readonly showForm = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly saving = signal(false);
  fName = ''; fCode = ''; fColor = '#2563eb';

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.carrierService.getCarriers().subscribe({
      next: (cs) => { this.carriers.set(cs); this.loading.set(false); },
      error: () => { this.loadError.set('Could not reach the API (free tier may be waking up). Try Refresh.'); this.loading.set(false); }
    });
  }

  openAdd(): void { this.editingId.set(null); this.fName = ''; this.fCode = ''; this.fColor = '#2563eb'; this.showForm.set(true); }
  openEdit(c: Carrier): void { this.editingId.set(c.id); this.fName = c.name; this.fCode = c.code; this.fColor = c.color; this.showForm.set(true); }
  cancelForm(): void { this.showForm.set(false); }

  save(): void {
    if (!this.fName.trim() || !this.fCode.trim()) { this.toast.show('Name and code are required.', 'error'); return; }
    this.saving.set(true);
    const id = this.editingId();
    const done = (verb: string) => { this.toast.show(`Carrier ${verb}.`, 'success'); this.saving.set(false); this.showForm.set(false); this.load(); };
    const dto: SaveCarrier = { name: this.fName.trim(), code: this.fCode.trim(), color: this.fColor };

    if (id === null) {
      this.carrierService.createCarrier(dto).subscribe({ next: () => done('created'), error: (e) => this.err(e, 'Could not create the carrier.') });
    } else {
      this.carrierService.updateCarrier({ ...dto, id }).subscribe({ next: () => done('updated'), error: (e) => this.err(e, 'Could not update the carrier.') });
    }
  }

  private err(e: any, fallback: string): void {
    this.saving.set(false);
    if (e?.status === 401) { this.auth.logout(); this.toast.show('Your session expired. Please log in again.', 'error'); return; }
    this.toast.show(e?.error?.errors?.[0] ?? e?.error?.detail ?? fallback, 'error');
  }
}
