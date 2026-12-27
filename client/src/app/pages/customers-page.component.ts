import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CustomerService } from '../services/customer.service';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';
import { PageHeaderComponent } from '../shared/page-header.component';
import { TranslatePipe } from '../shared/translate.pipe';
import { I18nService } from '../services/i18n.service';
import { CreateCustomer, Customer, UpdateCustomer } from '../models';

interface PageMeta { page: number; totalPages: number; totalCount: number; hasPrevious: boolean; hasNext: boolean; }
const EMPTY_META: PageMeta = { page: 1, totalPages: 1, totalCount: 0, hasPrevious: false, hasNext: false };
const PAGE_SIZE = 10;

@Component({
  selector: 'app-customers-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, PageHeaderComponent, TranslatePipe],
  templateUrl: './customers-page.component.html',
  styles: [`
    .toolbar { display: flex; gap: 10px; margin-bottom: 14px; }
    .toolbar .search { flex: 1; }
    .customer-form { background: var(--card-2); border: 1px solid var(--border); border-radius: 10px; padding: 14px; margin-bottom: 14px; }
    .customer-form h3 { margin: 0 0 10px; }
    .form-row { display: flex; gap: 10px; margin-bottom: 10px; flex-wrap: wrap; }
    .form-row > input { flex: 1; min-width: 160px; }
    .form-actions { display: flex; align-items: center; gap: 10px; }
    .cname a { color: var(--text); font-weight: 600; text-decoration: none; }
    .cname a:hover { color: var(--green); }
  `]
})
export class CustomersPageComponent implements OnInit {
  private readonly customerService = inject(CustomerService);
  readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);

  readonly customers = signal<Customer[]>([]);
  readonly meta = signal<PageMeta>(EMPTY_META);
  readonly loading = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly search = signal('');

  readonly showForm = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly saving = signal(false);
  cName = ''; cEmail = ''; cPhone = '';

  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void { this.load(1); }

  load(page: number): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.customerService.getCustomers(page, PAGE_SIZE, this.search()).subscribe({
      next: (res) => {
        this.customers.set(res.items);
        this.meta.set({ page: res.page, totalPages: res.totalPages, totalCount: res.totalCount, hasPrevious: res.hasPrevious, hasNext: res.hasNext });
        this.loading.set(false);
      },
      error: () => { this.loadError.set(this.i18n.t('api.unreachable')); this.loading.set(false); }
    });
  }

  onSearchChange(value: string): void {
    this.search.set(value);
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.load(1), 350);
  }

  goto(delta: number): void {
    const next = this.meta().page + delta;
    if (next >= 1 && next <= this.meta().totalPages) this.load(next);
  }

  openAdd(): void { this.editingId.set(null); this.cName = ''; this.cEmail = ''; this.cPhone = ''; this.showForm.set(true); }
  openEdit(c: Customer): void { this.editingId.set(c.id); this.cName = c.name; this.cEmail = c.email ?? ''; this.cPhone = c.phone ?? ''; this.showForm.set(true); }
  cancelForm(): void { this.showForm.set(false); }

  save(): void {
    if (!this.cName.trim()) { this.toast.show(this.i18n.t('toast.customer_name_required'), 'error'); return; }
    this.saving.set(true);
    const id = this.editingId();
    const email = this.cEmail.trim() || null;
    const phone = this.cPhone.trim() || null;
    const done = (key: string) => { this.toast.show(this.i18n.t(key), 'success'); this.saving.set(false); this.showForm.set(false); this.load(this.meta().page); };

    if (id === null) {
      const dto: CreateCustomer = { name: this.cName.trim(), email, phone };
      this.customerService.createCustomer(dto).subscribe({ next: () => done('toast.customer_created'), error: (e) => this.err(e, 'toast.could_not_create_customer') });
    } else {
      const dto: UpdateCustomer = { id, name: this.cName.trim(), email, phone };
      this.customerService.updateCustomer(dto).subscribe({ next: () => done('toast.customer_updated'), error: (e) => this.err(e, 'toast.could_not_update_customer') });
    }
  }

  private err(e: any, fallbackKey: string): void {
    this.saving.set(false);
    if (e?.status === 401) { this.auth.logout(); this.toast.show(this.i18n.t('toast.session_expired'), 'error'); return; }
    this.toast.show(e?.error?.errors?.[0] ?? this.i18n.t(fallbackKey), 'error');
  }
}
