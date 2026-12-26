import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductService } from './services/product.service';
import { OrderService } from './services/order.service';
import { Product, Order, CreateOrder } from './models';

type StockLevel = 'out' | 'low' | 'ok';
type SortKey = 'name' | 'price' | 'stockQuantity';
type SortDir = 'asc' | 'desc';
interface Toast { text: string; type: 'success' | 'error'; }

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly orderService = inject(OrderService);

  readonly products = signal<Product[]>([]);
  readonly orders = signal<Order[]>([]);
  readonly loading = signal(false);
  readonly slowLoading = signal(false);
  readonly submitting = signal(false);
  readonly cancellingId = signal<number | null>(null);
  readonly loadError = signal<string | null>(null);
  readonly toast = signal<Toast | null>(null);

  readonly quantities = signal<Record<number, number>>({});
  readonly search = signal('');
  readonly sortKey = signal<SortKey>('name');
  readonly sortDir = signal<SortDir>('asc');
  customerName = '';

  private slowTimer: ReturnType<typeof setTimeout> | null = null;
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  /** Products after search filter + column sort. */
  readonly visibleProducts = computed(() => {
    const term = this.search().trim().toLowerCase();
    const key = this.sortKey();
    const dir = this.sortDir() === 'asc' ? 1 : -1;

    return this.products()
      .filter((p) => !term || p.name.toLowerCase().includes(term) || p.sku.toLowerCase().includes(term))
      .slice()
      .sort((a, b) => {
        const av = a[key];
        const bv = b[key];
        if (typeof av === 'string' && typeof bv === 'string') return av.localeCompare(bv) * dir;
        return ((av as number) - (bv as number)) * dir;
      });
  });

  readonly orderTotal = computed(() => {
    const q = this.quantities();
    return this.products().reduce((sum, p) => sum + (q[p.id] ?? 0) * p.price, 0);
  });

  readonly itemCount = computed(() => {
    const q = this.quantities();
    return Object.values(q).reduce((n, v) => n + (v ?? 0), 0);
  });

  readonly hasSelection = computed(() => this.itemCount() > 0);

  // Dashboard stats
  readonly productCount = computed(() => this.products().length);
  readonly orderCount = computed(() => this.orders().length);
  readonly revenue = computed(() =>
    this.orders()
      .filter((o) => o.status !== 'Cancelled')
      .reduce((sum, o) => sum + o.total, 0));

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.slowLoading.set(false);
    if (this.slowTimer) clearTimeout(this.slowTimer);
    this.slowTimer = setTimeout(() => {
      if (this.loading()) this.slowLoading.set(true);
    }, 2500);

    this.productService.getProducts().subscribe({
      next: (products) => {
        this.products.set(products);
        this.stopLoading();
      },
      error: () => {
        this.loadError.set('Could not reach the API. It runs on a free tier and may be waking up — give it a moment and hit Refresh.');
        this.stopLoading();
      }
    });

    this.orderService.getOrders().subscribe({
      next: (orders) => this.orders.set(orders),
      error: () => { /* load error already surfaced from products */ }
    });
  }

  private stopLoading(): void {
    this.loading.set(false);
    this.slowLoading.set(false);
    if (this.slowTimer) clearTimeout(this.slowTimer);
  }

  private showToast(text: string, type: 'success' | 'error'): void {
    this.toast.set({ text, type });
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toast.set(null), type === 'success' ? 3500 : 5000);
  }

  dismissToast(): void {
    this.toast.set(null);
    if (this.toastTimer) clearTimeout(this.toastTimer);
  }

  toggleSort(key: SortKey): void {
    if (this.sortKey() === key) {
      this.sortDir.update((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      this.sortKey.set(key);
      this.sortDir.set('asc');
    }
  }

  sortIcon(key: SortKey): string {
    if (this.sortKey() !== key) return '';
    return this.sortDir() === 'asc' ? '▲' : '▼';
  }

  qtyOf(id: number): number {
    return this.quantities()[id] ?? 0;
  }

  setQty(product: Product, value: number): void {
    const clamped = Math.max(0, Math.min(value, product.stockQuantity));
    this.quantities.update((q) => ({ ...q, [product.id]: clamped }));
  }

  increment(product: Product): void {
    this.setQty(product, this.qtyOf(product.id) + 1);
  }

  decrement(product: Product): void {
    this.setQty(product, this.qtyOf(product.id) - 1);
  }

  clearSelection(): void {
    this.quantities.set({});
  }

  stockLevel(product: Product): StockLevel {
    if (product.stockQuantity <= 0) return 'out';
    if (product.stockQuantity <= 30) return 'low';
    return 'ok';
  }

  submit(): void {
    const q = this.quantities();
    const items = this.products()
      .filter((p) => (q[p.id] ?? 0) > 0)
      .map((p) => ({ productId: p.id, quantity: q[p.id] }));

    if (!this.customerName.trim()) {
      this.showToast('Please enter a customer name.', 'error');
      return;
    }
    if (items.length === 0) {
      this.showToast('Add at least one product with a quantity.', 'error');
      return;
    }

    const dto: CreateOrder = { customerName: this.customerName.trim(), items };
    this.submitting.set(true);

    this.orderService.createOrder(dto).subscribe({
      next: (order) => {
        this.showToast(`Order #${order.id} created — total $${order.total.toFixed(2)}.`, 'success');
        this.customerName = '';
        this.quantities.set({});
        this.submitting.set(false);
        this.loadAll();
      },
      error: (err) => {
        const message = err?.error?.errors?.[0] ?? 'Could not create the order.';
        this.showToast(message, 'error');
        this.submitting.set(false);
      }
    });
  }

  cancel(order: Order): void {
    this.cancellingId.set(order.id);
    this.orderService.cancelOrder(order.id).subscribe({
      next: (o) => {
        this.showToast(`Order #${o.id} cancelled — stock restored.`, 'success');
        this.cancellingId.set(null);
        this.loadAll();
      },
      error: (err) => {
        const message = err?.error?.errors?.[0] ?? 'Could not cancel the order.';
        this.showToast(message, 'error');
        this.cancellingId.set(null);
      }
    });
  }
}
