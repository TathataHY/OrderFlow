import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../core/api';
import { Carrier, SaveCarrier } from '../models';

@Injectable({ providedIn: 'root' })
export class CarrierService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE_URL}/carriers`;

  getCarriers(): Observable<Carrier[]> {
    return this.http.get<Carrier[]>(this.url);
  }

  createCarrier(carrier: SaveCarrier): Observable<Carrier> {
    return this.http.post<Carrier>(this.url, carrier);
  }

  updateCarrier(carrier: SaveCarrier): Observable<Carrier> {
    return this.http.put<Carrier>(`${this.url}/${carrier.id}`, carrier);
  }
}
