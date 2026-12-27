import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductService } from '../services/product.service';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';
import { PageHeaderComponent } from '../shared/page-header.component';
import { TranslatePipe } from '../shared/translate.pipe';
import { I18nService } from '../services/i18n.service';
import { CreateProduct, Product, UpdateProduct } from '../models';

type SortKey = 'name' | 'price' | 'stockQuantity';
type SortDir = 'asc' | 'desc';
interface PageMeta { page: number; totalPages: number; totalCount: number; hasPrevious: boolean; hasNext: boolean; }
const EMPTY_META: PageMeta = { page: 1, totalPages: 1, totalCount: 0, hasPrevious: false, hasNext: false };
const PAGE_SIZE = 10;

@Component({
  selector: 'app-products-page',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeaderComponent, TranslatePipe],
  templateUrl: './products-page.component.html',
  styles: [`
    .toolbar { display: flex; gap: 10px; margin-bottom: 14px; }
    .toolbar .search { flex: 1; }
    .product-form { background: var(--card-2); border: 1px solid var(--border); border-radius: 10px; padding: 14px; margin-bottom: 14px; }
    .product-form h3 { margin: 0 0 10px; }
    .form-row { display: flex; gap: 10px; margin-bottom: 10px; }
    .form-row > input[type="text"] { flex: 1; }
    .form-row label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--muted); flex: 1; }
    .form-row label input { width: 100%; }
    .form-actions { display: flex; align-items: center; gap: 10px; }
  `]
})
export class ProductsPageComponent implements OnInit {
  private readonly productService = inject(ProductService);
  readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);

  readonly products = signal<Product[]>([]);
  readonly meta = signal<PageMeta>(EMPTY_META);
  readonly loading = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly search = signal('');
  readonly sortKey = signal<SortKey>('name');
  readonly sortDir = signal<SortDir>('asc');

  readonly showForm = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly saving = signal(false);
  pName = ''; pSku = ''; pPrice = 0; pStock = 0;

  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  readonly visible = computed(() => {
    const key = this.sortKey();
    const dir = this.sortDir() === 'asc' ? 1 : -1;
    return this.products().slice().sort((a, b) => {
      const av = a[key]; const bv = b[key];
      if (typeof av === 'string' && typeof bv === 'string') return av.localeCompare(bv) * dir;
      return ((av as number) - (bv as number)) * dir;
    });
  });

  ngOnInit(): void { this.load(1); }

  load(page: number): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.productService.getProducts(page, PAGE_SIZE, this.search()).subscribe({
      next: (res) => {
        this.products.set(res.items);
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

  toggleSort(key: SortKey): void {
    if (this.sortKey() === key) this.sortDir.update((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { this.sortKey.set(key); this.sortDir.set('asc'); }
  }
  sortIcon(key: SortKey): string { return this.sortKey() !== key ? '' : (this.sortDir() === 'asc' ? '▲' : '▼'); }

  stockLevel(p: Product): 'out' | 'low' | 'ok' {
    if (p.stockQuantity <= 0) return 'out';
    if (p.stockQuantity <= 30) return 'low';
    return 'ok';
  }

  downloadCsv(): void {
    const a = document.createElement('a');
    a.href = this.productService.exportUrl(this.search());
    a.download = 'products.csv';
    a.click();
  }

  openAdd(): void { this.editingId.set(null); this.pName = ''; this.pSku = ''; this.pPrice = 0; this.pStock = 0; this.showForm.set(true); }
  openEdit(p: Product): void { this.editingId.set(p.id); this.pName = p.name; this.pSku = p.sku; this.pPrice = p.price; this.pStock = p.stockQuantity; this.showForm.set(true); }
  cancelForm(): void { this.showForm.set(false); }

  save(): void {
    if (!this.pName.trim() || !this.pSku.trim()) { this.toast.show(this.i18n.t('toast.product_name_sku_required'), 'error'); return; }
    this.saving.set(true);
    const id = this.editingId();
    const done = (key: string) => { this.toast.show(this.i18n.t(key), 'success'); this.saving.set(false); this.showForm.set(false); this.load(this.meta().page); };

    if (id === null) {
      const dto: CreateProduct = { name: this.pName.trim(), sku: this.pSku.trim(), price: this.pPrice, stockQuantity: this.pStock };
      this.productService.createProduct(dto).subscribe({ next: () => done('toast.product_created'), error: (e) => this.err(e, 'toast.could_not_create_product') });
    } else {
      const dto: UpdateProduct = { id, name: this.pName.trim(), sku: this.pSku.trim(), price: this.pPrice, stockQuantity: this.pStock };
      this.productService.updateProduct(dto).subscribe({ next: () => done('toast.product_updated'), error: (e) => this.err(e, 'toast.could_not_update_product') });
    }
  }

  private err(e: any, fallbackKey: string): void {
    this.saving.set(false);
    if (e?.status === 401) { this.auth.logout(); this.toast.show(this.i18n.t('toast.session_expired'), 'error'); return; }
    this.toast.show(e?.error?.errors?.[0] ?? this.i18n.t(fallbackKey), 'error');
  }
}
