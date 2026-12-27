import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CustomerService } from '../services/customer.service';
import { TranslatePipe } from '../shared/translate.pipe';
import { CustomerDetail } from '../models';

@Component({
  selector: 'app-customer-detail-page',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslatePipe],
  templateUrl: './customer-detail-page.component.html',
  styles: [`
    .back { display: inline-block; margin-bottom: 14px; }
    .detail-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
    .meta { color: var(--muted); font-size: 14px; margin: 4px 0 18px; }
    .stat-row { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; margin-bottom: 20px; }
    .stat { background: var(--card-2); border: 1px solid var(--border); border-radius: 10px; padding: 16px; }
    .stat .label { font-size: 12px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.4px; }
    .stat .value { font-size: 24px; font-weight: 800; margin-top: 4px; }
    .ordlink a { color: var(--text); font-weight: 600; text-decoration: none; }
    .ordlink a:hover { color: var(--green); }
  `]
})
export class CustomerDetailPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly customerService = inject(CustomerService);

  readonly customer = signal<CustomerDetail | null>(null);
  readonly loading = signal(true);
  readonly notFound = signal(false);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.loading.set(true);
    this.notFound.set(false);
    this.customerService.getCustomer(id).subscribe({
      next: (c) => { this.customer.set(c); this.loading.set(false); },
      error: (e) => { this.loading.set(false); if (e?.status === 404) this.notFound.set(true); }
    });
  }

  statusClass(status: string): string { return 's-' + status.toLowerCase(); }
}
