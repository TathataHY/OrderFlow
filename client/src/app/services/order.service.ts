import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../core/api';
import { CreateOrder, Order, PagedResult } from '../models';

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE_URL}/orders`;

  getOrders(page = 1, pageSize = 20, status?: string): Observable<PagedResult<Order>> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (status?.trim()) {
      params = params.set('status', status.trim());
    }
    return this.http.get<PagedResult<Order>>(this.url, { params });
  }

  getOrder(id: number): Observable<Order> {
    return this.http.get<Order>(`${this.url}/${id}`);
  }

  createOrder(order: CreateOrder): Observable<Order> {
    return this.http.post<Order>(this.url, order);
  }

  cancelOrder(id: number): Observable<Order> {
    return this.http.post<Order>(`${this.url}/${id}/cancel`, {});
  }

  shipOrder(id: number, carrierId: number): Observable<Order> {
    return this.http.post<Order>(`${this.url}/${id}/ship`, { carrierId });
  }

  /** Public CSV export URL (no auth required), optionally filtered by status / date range. */
  exportUrl(status?: string, from?: string, to?: string): string {
    const parts: string[] = [];
    if (status?.trim()) parts.push(`status=${encodeURIComponent(status.trim())}`);
    if (from) parts.push(`from=${from}`);
    if (to) parts.push(`to=${to}`);
    return `${this.url}/export.csv${parts.length ? '?' + parts.join('&') : ''}`;
  }
}
