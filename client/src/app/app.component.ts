import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductService } from './services/product.service';
import { OrderService } from './services/order.service';
import { AuthService } from './services/auth.service';
import { Product, Order, CreateOrder, CreateProduct, UpdateProduct } from './models';

type StockLevel = 'out' | 'low' | 'ok';
type SortKey = 'name' | 'price' | 'stockQuantity';
type SortDir = 'asc' | 'desc';
interface Toast { text: string; type: 'success' | 'error'; }
interface PageMeta { page: number; totalPages: number; totalCount: number; hasPrevious: boolean; hasNext: boolean; }

const EMPTY_META: PageMeta = { page: 1, totalPages: 1, totalCount: 0, hasPrevious: false, hasNext: false };
const PAGE_SIZE = 20;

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
  readonly auth = inject(AuthService);

  readonly products = signal<Product[]>([]);
  readonly orders = signal<Order[]>([]);
  readonly productsMeta = signal<PageMeta>(EMPTY_META);
  readonly ordersMeta = signal<PageMeta>(EMPTY_META);

  readonly loading = signal(false);
  readonly slowLoading = signal(false);
  readonly submitting = signal(false);
  readonly cancellingId = signal<number | null>(null);
  readonly shippingId = signal<number | null>(null);
  readonly loadError = signal<string | null>(null);
  readonly toast = signal<Toast | null>(null);

  readonly quantities = signal<Record<number, number>>({});
  readonly search = signal('');
  readonly statusFilter = signal('');
  readonly sortKey = signal<SortKey>('name');
  readonly sortDir = signal<SortDir>('asc');
  customerName = '';

  // Login form
  loginUsername = '';
  loginPassword = '';
  readonly loggingIn = signal(false);

  // Product add/edit form
  readonly showProductForm = signal(false);
  readonly editingId = signal<number | null>(null);
  pName = '';
  pSku = '';
  pPrice = 0;
  pStock = 0;
  readonly savingProduct = signal(false);

  private slowTimer: ReturnType<typeof setTimeout> | null = null;
  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  /** Client-side sort of the current product page (search/paging are server-side). */
  readonly visibleProducts = computed(() => {
    const key = this.sortKey();
    const dir = this.sortDir() === 'asc' ? 1 : -1;
    return this.products().slice().sort((a, b) => {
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

  readonly productCount = computed(() => this.productsMeta().totalCount);
  readonly orderCount = computed(() => this.ordersMeta().totalCount);
  readonly revenue = computed(() =>
    this.orders()
      .filter((o) => o.status !== 'Cancelled')
      .reduce((sum, o) => sum + o.total, 0));

  ngOnInit(): void {
    this.loadProducts(1);
    this.loadOrders(1);
  }

  private refreshAll(): void {
    this.loadProducts(this.productsMeta().page);
    this.loadOrders(this.ordersMeta().page);
  }

  loadProducts(page: number): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.slowLoading.set(false);
    if (this.slowTimer) clearTimeout(this.slowTimer);
    this.slowTimer = setTimeout(() => {
      if (this.loading()) this.slowLoading.set(true);
    }, 2500);

    this.productService.getProducts(page, PAGE_SIZE, this.search()).subscribe({
      next: (res) => {
        this.products.set(res.items);
        this.productsMeta.set({
          page: res.page, totalPages: res.totalPages, totalCount: res.totalCount,
          hasPrevious: res.hasPrevious, hasNext: res.hasNext
        });
        this.stopLoading();
      },
      error: () => {
        this.loadError.set('Could not reach the API. It runs on a free tier and may be waking up — give it a moment and hit Refresh.');
        this.stopLoading();
      }
    });
  }

  loadOrders(page: number): void {
    this.orderService.getOrders(page, PAGE_SIZE, this.statusFilter()).subscribe({
      next: (res) => {
        this.orders.set(res.items);
        this.ordersMeta.set({
          page: res.page, totalPages: res.totalPages, totalCount: res.totalCount,
          hasPrevious: res.hasPrevious, hasNext: res.hasNext
        });
      },
      error: () => { /* products already surfaces the connection error */ }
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

  // ---- Search & filter ----
  onSearchChange(value: string): void {
    this.search.set(value);
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.loadProducts(1), 350);
  }

  onStatusFilterChange(value: string): void {
    this.statusFilter.set(value);
    this.loadOrders(1);
  }

  // ---- Pagination ----
  gotoProductsPage(delta: number): void {
    const next = this.productsMeta().page + delta;
    if (next >= 1 && next <= this.productsMeta().totalPages) this.loadProducts(next);
  }

  gotoOrdersPage(delta: number): void {
    const next = this.ordersMeta().page + delta;
    if (next >= 1 && next <= this.ordersMeta().totalPages) this.loadOrders(next);
  }

  // ---- Sort ----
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

  // ---- Cart ----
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

  // ---- Auth ----
  login(): void {
    if (!this.loginUsername.trim() || !this.loginPassword) {
      this.showToast('Enter username and password.', 'error');
      return;
    }
    this.loggingIn.set(true);
    this.auth.login(this.loginUsername.trim(), this.loginPassword).subscribe({
      next: (res) => {
        this.showToast(`Welcome, ${res.username}.`, 'success');
        this.loginUsername = '';
        this.loginPassword = '';
        this.loggingIn.set(false);
      },
      error: () => {
        this.showToast('Invalid username or password.', 'error');
        this.loggingIn.set(false);
      }
    });
  }

  useDemo(): void {
    this.loginUsername = 'demo';
    this.loginPassword = 'demo12345';
    this.login();
  }

  logout(): void {
    this.auth.logout();
    this.showToast('Logged out.', 'success');
  }

  // ---- Orders ----
  submit(): void {
    if (!this.auth.isAuthenticated()) {
      this.showToast('Log in (demo) to create orders.', 'error');
      return;
    }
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
        this.refreshAll();
      },
      error: (err) => this.handleWriteError(err, 'Could not create the order.', () => this.submitting.set(false))
    });
  }

  cancel(order: Order): void {
    this.cancellingId.set(order.id);
    this.orderService.cancelOrder(order.id).subscribe({
      next: (o) => {
        this.showToast(`Order #${o.id} cancelled — stock restored.`, 'success');
        this.cancellingId.set(null);
        this.refreshAll();
      },
      error: (err) => this.handleWriteError(err, 'Could not cancel the order.', () => this.cancellingId.set(null))
    });
  }

  ship(order: Order): void {
    this.shippingId.set(order.id);
    this.orderService.shipOrder(order.id).subscribe({
      next: (o) => {
        this.showToast(`Order #${o.id} marked as shipped.`, 'success');
        this.shippingId.set(null);
        this.refreshAll();
      },
      error: (err) => this.handleWriteError(err, 'Could not ship the order.', () => this.shippingId.set(null))
    });
  }

  // ---- Product CRUD ----
  openAddProduct(): void {
    this.editingId.set(null);
    this.pName = '';
    this.pSku = '';
    this.pPrice = 0;
    this.pStock = 0;
    this.showProductForm.set(true);
  }

  openEditProduct(product: Product): void {
    this.editingId.set(product.id);
    this.pName = product.name;
    this.pSku = product.sku;
    this.pPrice = product.price;
    this.pStock = product.stockQuantity;
    this.showProductForm.set(true);
  }

  cancelProductForm(): void {
    this.showProductForm.set(false);
  }

  saveProduct(): void {
    if (!this.pName.trim() || !this.pSku.trim()) {
      this.showToast('Name and SKU are required.', 'error');
      return;
    }
    this.savingProduct.set(true);
    const id = this.editingId();

    const done = (verb: string) => {
      this.showToast(`Product ${verb}.`, 'success');
      this.savingProduct.set(false);
      this.showProductForm.set(false);
      this.loadProducts(this.productsMeta().page);
    };

    if (id === null) {
      const dto: CreateProduct = { name: this.pName.trim(), sku: this.pSku.trim(), price: this.pPrice, stockQuantity: this.pStock };
      this.productService.createProduct(dto).subscribe({
        next: () => done('created'),
        error: (err) => this.handleWriteError(err, 'Could not create the product.', () => this.savingProduct.set(false))
      });
    } else {
      const dto: UpdateProduct = { id, name: this.pName.trim(), sku: this.pSku.trim(), price: this.pPrice, stockQuantity: this.pStock };
      this.productService.updateProduct(dto).subscribe({
        next: () => done('updated'),
        error: (err) => this.handleWriteError(err, 'Could not update the product.', () => this.savingProduct.set(false))
      });
    }
  }

  private handleWriteError(err: any, fallback: string, cleanup: () => void): void {
    cleanup();
    if (err?.status === 401) {
      this.auth.logout();
      this.showToast('Your session expired. Please log in again.', 'error');
      return;
    }
    const message = err?.error?.errors?.[0] ?? fallback;
    this.showToast(message, 'error');
  }
}
