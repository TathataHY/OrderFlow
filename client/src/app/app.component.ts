import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductService } from './services/product.service';
import { OrderService } from './services/order.service';
import { Product, Order, CreateOrder } from './models';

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
  readonly submitting = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);

  customerName = '';
  quantities: Record<number, number | null> = {};

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.loading.set(true);
    this.error.set(null);

    this.productService.getProducts().subscribe({
      next: (products) => {
        this.products.set(products);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not reach the API. Make sure the backend is running on localhost:8080.');
        this.loading.set(false);
      }
    });

    this.orderService.getOrders().subscribe({
      next: (orders) => this.orders.set(orders),
      error: () => { /* products error already surfaced */ }
    });
  }

  get hasSelection(): boolean {
    return Object.values(this.quantities).some((q) => (q ?? 0) > 0);
  }

  submit(): void {
    this.error.set(null);
    this.success.set(null);

    const items = this.products()
      .filter((p) => (this.quantities[p.id] ?? 0) > 0)
      .map((p) => ({ productId: p.id, quantity: this.quantities[p.id] as number }));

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
        this.success.set(`Order #${order.id} created - total $${order.total.toFixed(2)}.`);
        this.customerName = '';
        this.quantities = {};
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
