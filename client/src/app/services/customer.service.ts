import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../core/api';
import { CreateCustomer, Customer, CustomerDetail, PagedResult, UpdateCustomer } from '../models';

@Injectable({ providedIn: 'root' })
export class CustomerService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE_URL}/customers`;

  getCustomers(page = 1, pageSize = 20, search?: string): Observable<PagedResult<Customer>> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (search?.trim()) {
      params = params.set('search', search.trim());
    }
    return this.http.get<PagedResult<Customer>>(this.url, { params });
  }

  getCustomer(id: number): Observable<CustomerDetail> {
    return this.http.get<CustomerDetail>(`${this.url}/${id}`);
  }

  createCustomer(customer: CreateCustomer): Observable<Customer> {
    return this.http.post<Customer>(this.url, customer);
  }

  updateCustomer(customer: UpdateCustomer): Observable<Customer> {
    return this.http.put<Customer>(`${this.url}/${customer.id}`, customer);
  }
}
