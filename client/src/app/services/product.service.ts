import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../core/api';
import { CreateProduct, PagedResult, Product, UpdateProduct } from '../models';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE_URL}/products`;

  getProducts(page = 1, pageSize = 20, search?: string): Observable<PagedResult<Product>> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (search?.trim()) {
      params = params.set('search', search.trim());
    }
    return this.http.get<PagedResult<Product>>(this.url, { params });
  }

  createProduct(product: CreateProduct): Observable<Product> {
    return this.http.post<Product>(this.url, product);
  }

  updateProduct(product: UpdateProduct): Observable<Product> {
    return this.http.put<Product>(`${this.url}/${product.id}`, product);
  }

  /** Public CSV export URL (no auth required), optionally filtered by search. */
  exportUrl(search?: string): string {
    const q = search?.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
    return `${this.url}/export.csv${q}`;
  }
}
