import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../core/api';
import { PagedResult, Shipment } from '../models';

@Injectable({ providedIn: 'root' })
export class ShipmentService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE_URL}/shipments`;

  getShipments(page = 1, pageSize = 20, status?: string, carrierId?: number): Observable<PagedResult<Shipment>> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (status?.trim()) params = params.set('status', status.trim());
    if (carrierId) params = params.set('carrierId', carrierId);
    return this.http.get<PagedResult<Shipment>>(this.url, { params });
  }

  getByOrder(orderId: number): Observable<Shipment> {
    return this.http.get<Shipment>(`${this.url}/by-order/${orderId}`);
  }

  deliver(id: number): Observable<Shipment> {
    return this.http.post<Shipment>(`${this.url}/${id}/deliver`, {});
  }

  fail(id: number): Observable<Shipment> {
    return this.http.post<Shipment>(`${this.url}/${id}/fail`, {});
  }
}
