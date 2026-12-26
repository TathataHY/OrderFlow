import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../core/api';
import { CreateOrder, Order } from '../models';

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE_URL}/orders`;

  getOrders(): Observable<Order[]> {
    return this.http.get<Order[]>(this.url);
  }

  createOrder(order: CreateOrder): Observable<Order> {
    return this.http.post<Order>(this.url, order);
  }

  cancelOrder(id: number): Observable<Order> {
    return this.http.post<Order>(`${this.url}/${id}/cancel`, {});
  }
}
