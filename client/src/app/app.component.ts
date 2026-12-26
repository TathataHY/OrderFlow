import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductService } from './services/product.service';
import { OrderService } from './services/order.service';
import { Product, Order, CreateOrder } from './models';

type StockLevel = 'out' | 'low' | 'ok';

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
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);

  readonly quantities = signal<Record<number, number>>({});
  customerName = '';

  private slowTimer: ReturnType<typeof setTimeout> | null = null;

  /** Running total of the current selection. */
  readonly orderTotal = computed(() => {
    const q = this.quantities();
    return this.products().reduce((sum, p) => sum + (q[p.id] ?? 0) * p.price, 0);
  });

  /** Number of units currently selected. */
  readonly itemCount = computed(() => {
    const q = this.quantities();
    return Object.values(q).reduce((n, v) => n + (v ?? 0), 0);
  });

  readonly hasSelection = computed(() => this.itemCount() > 0);

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.loading.set(true);
    this.error.set(null);
    this.slowLoading.set(false);
    if (this.slowTimer) clearTimeout(this.slowTimer);
    // The free-tier API can cold-start; after a short wait, reassure the user.
    this.slowTimer = setTimeout(() => {
      if (this.loading()) this.slowLoading.set(true);
    }, 2500);

    this.productService.getProducts().subscribe({
      next: (products) => {
        this.products.set(products);
        this.stopLoading();
      },
      error: () => {
        this.error.set('Could not reach the API. It runs on a free tier and may be waking up — give it a moment and hit Refresh.');
        this.stopLoading();
      }
    });

    this.orderService.getOrders().subscribe({
      next: (orders) => this.orders.set(orders),
      error: () => { /* products error already surfaces the connection problem */ }
    });
  }

  private stopLoading(): void {
    this.loading.set(false);
    this.slowLoading.set(false);
    if (this.slowTimer) clearTimeout(this.slowTimer);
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

  stockLevel(product: Product): StockLevel {
    if (product.stockQuantity <= 0) return 'out';
    if (product.stockQuantity <= 30) return 'low';
    return 'ok';
  }

  submit(): void {
    this.error.set(null);
    this.success.set(null);

    const q = this.quantities();
    const items = this.products()
      .filter((p) => (q[p.id] ?? 0) > 0)
      .map((p) => ({ productId: p.id, quantity: q[p.id] }));

    if (!this.customerName.trim()) {
      this.error.set('Please enter a customer name.');
      return;
    }
    if (items.length === 0) {
      this.error.set('Add at least one product with a quantity.');
      return;
    }

    const dto: CreateOrder = { customerName: this.customerName.trim(), items };
    this.submitting.set(true);

    this.orderService.createOrder(dto).subscribe({
      next: (order) => {
        this.success.set(`Order #${order.id} created — total $${order.total.toFixed(2)}.`);
        this.customerName = '';
        this.quantities.set({});
        this.submitting.set(false);
        this.loadAll();
      },
      error: (err) => {
        const message = err?.error?.errors?.[0] ?? 'Could not create the order.';
        this.error.set(message);
        this.submitting.set(false);
      }
    });
  }
}
