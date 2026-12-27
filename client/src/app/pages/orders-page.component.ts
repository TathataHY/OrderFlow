import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ProductService } from '../services/product.service';
import { OrderService } from '../services/order.service';
import { CustomerService } from '../services/customer.service';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';
import { RealtimeService } from '../services/realtime.service';
import { PageHeaderComponent } from '../shared/page-header.component';
import { TranslatePipe } from '../shared/translate.pipe';
import { I18nService } from '../services/i18n.service';
import { CreateOrder, Customer, Order, Product } from '../models';

interface PageMeta { page: number; totalPages: number; totalCount: number; hasPrevious: boolean; hasNext: boolean; }
const EMPTY_META: PageMeta = { page: 1, totalPages: 1, totalCount: 0, hasPrevious: false, hasNext: false };
const PAGE_SIZE = 10;

@Component({
  selector: 'app-orders-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, PageHeaderComponent, TranslatePipe],
  templateUrl: './orders-page.component.html',
  styles: [`
    .grid { display: grid; grid-template-columns: 1.3fr 1fr; gap: 20px; }
    @media (max-width: 860px) { .grid { grid-template-columns: 1fr; } }
    .summary { display: flex; align-items: center; justify-content: space-between; margin-top: 14px; padding: 12px 14px; background: var(--card-2); border: 1px solid var(--border); border-radius: 10px; }
    .summary-right { display: inline-flex; align-items: center; gap: 12px; }
    .summary-total { font-weight: 700; color: var(--green); font-size: 16px; }
    .customer-pick { margin-top: 14px; }
    .customer-pick select { width: 100%; }
    .head-actions { display: inline-flex; align-items: center; gap: 10px; }
    .order-form { display: flex; gap: 10px; margin-top: 10px; }
    .order-form .name-input { flex: 1; }
    .order { display: block; text-decoration: none; color: inherit; border: 1px solid var(--border); border-radius: 10px; padding: 12px 14px; margin-bottom: 12px; background: var(--card-2); transition: border-color 0.12s; }
    .order:hover { border-color: var(--green); }
    .order.cancelled { opacity: 0.62; }
    .order-head { display: flex; justify-content: space-between; align-items: center; }
    .items { list-style: none; margin: 10px 0 6px; padding: 0; font-size: 14px; }
    .items li { display: flex; justify-content: space-between; padding: 3px 0; }
    .order-foot { display: flex; align-items: center; justify-content: space-between; margin-top: 6px; }
    .total { font-weight: 700; }
    .view { color: var(--green); font-weight: 600; font-size: 13px; }
  `]
})
export class OrdersPageComponent implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly orderService = inject(OrderService);
  private readonly customerService = inject(CustomerService);
  readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly realtime = inject(RealtimeService);
  private readonly i18n = inject(I18nService);

  constructor() {
    // Live refresh: when any order changes, reload the list and stock.
    let seen = 0;
    effect(() => {
      const n = this.realtime.events();
      if (n !== seen) { seen = n; if (n > 0) { this.loadOrders(this.meta().page); this.loadProducts(); } }
    });
  }

  readonly products = signal<Product[]>([]);
  readonly orders = signal<Order[]>([]);
  readonly customers = signal<Customer[]>([]);
  readonly meta = signal<PageMeta>(EMPTY_META);
  readonly loadError = signal<string | null>(null);
  readonly statusFilter = signal('');
  readonly submitting = signal(false);
  readonly quantities = signal<Record<number, number>>({});
  customerName = '';
  /** '' = walk-in (type a name); otherwise the chosen customer id (as a string from the select). */
  selectedCustomerId = '';

  readonly orderTotal = computed(() => {
    const q = this.quantities();
    return this.products().reduce((sum, p) => sum + (q[p.id] ?? 0) * p.price, 0);
  });
  readonly itemCount = computed(() => Object.values(this.quantities()).reduce((n, v) => n + (v ?? 0), 0));
  readonly hasSelection = computed(() => this.itemCount() > 0);

  ngOnInit(): void {
    this.loadProducts();
    this.loadOrders(1);
    this.customerService.getCustomers(1, 100).subscribe({
      next: (res) => this.customers.set(res.items),
      error: () => { /* non-blocking: walk-in orders still work */ }
    });
  }

  loadProducts(): void {
    this.productService.getProducts(1, 50).subscribe({
      next: (res) => this.products.set(res.items),
      error: () => this.loadError.set(this.i18n.t('api.unreachable'))
    });
  }

  loadOrders(page: number): void {
    this.orderService.getOrders(page, PAGE_SIZE, this.statusFilter()).subscribe({
      next: (res) => {
        this.orders.set(res.items);
        this.meta.set({ page: res.page, totalPages: res.totalPages, totalCount: res.totalCount, hasPrevious: res.hasPrevious, hasNext: res.hasNext });
      },
      error: () => { /* surfaced by products */ }
    });
  }

  onStatusFilterChange(value: string): void { this.statusFilter.set(value); this.loadOrders(1); }
  goto(delta: number): void { const n = this.meta().page + delta; if (n >= 1 && n <= this.meta().totalPages) this.loadOrders(n); }

  qtyOf(id: number): number { return this.quantities()[id] ?? 0; }
  setQty(p: Product, v: number): void { this.quantities.update((q) => ({ ...q, [p.id]: Math.max(0, Math.min(v, p.stockQuantity)) })); }
  increment(p: Product): void { this.setQty(p, this.qtyOf(p.id) + 1); }
  decrement(p: Product): void { this.setQty(p, this.qtyOf(p.id) - 1); }
  clearSelection(): void { this.quantities.set({}); }

  statusClass(status: string): string { return 's-' + status.toLowerCase(); }

  downloadCsv(): void {
    const a = document.createElement('a');
    a.href = this.orderService.exportUrl(this.statusFilter());
    a.download = 'orders.csv';
    a.click();
  }

  submit(): void {
    if (!this.auth.isAdmin()) { this.toast.show(this.i18n.t('toast.login_admin_orders'), 'error'); return; }
    const q = this.quantities();
    const items = this.products().filter((p) => (q[p.id] ?? 0) > 0).map((p) => ({ productId: p.id, quantity: q[p.id] }));

    // Either a registered customer is chosen, or a walk-in name is typed.
    const chosen = this.selectedCustomerId
      ? this.customers().find((c) => c.id === Number(this.selectedCustomerId))
      : undefined;
    const name = chosen ? chosen.name : this.customerName.trim();
    if (!name) { this.toast.show(this.i18n.t('toast.choose_customer'), 'error'); return; }
    if (items.length === 0) { this.toast.show(this.i18n.t('toast.add_product_qty'), 'error'); return; }

    const dto: CreateOrder = { customerName: name, items, customerId: chosen ? chosen.id : null };
    this.submitting.set(true);
    this.orderService.createOrder(dto).subscribe({
      next: (order) => {
        this.toast.show(this.i18n.t('toast.order_created', { n: order.id, total: '$' + order.total.toFixed(2) }), 'success');
        this.customerName = '';
        this.selectedCustomerId = '';
        this.quantities.set({});
        this.submitting.set(false);
        this.loadProducts();
        this.loadOrders(1);
      },
      error: (e) => {
        this.submitting.set(false);
        if (e?.status === 401) { this.auth.logout(); this.toast.show(this.i18n.t('toast.session_expired'), 'error'); return; }
        this.toast.show(e?.error?.errors?.[0] ?? this.i18n.t('toast.could_not_create_order'), 'error');
      }
    });
  }
}
