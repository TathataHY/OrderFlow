import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { API_BASE_URL } from '../core/api';
import { AuthResult } from '../models';

const TOKEN_KEY = 'of_token';
const USER_KEY = 'of_user';
const ROLE_KEY = 'of_role';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE_URL}/auth`;

  private readonly _token = signal<string | null>(localStorage.getItem(TOKEN_KEY));
  private readonly _username = signal<string | null>(localStorage.getItem(USER_KEY));
  private readonly _role = signal<string | null>(localStorage.getItem(ROLE_KEY));

  readonly username = this._username.asReadonly();
  readonly role = this._role.asReadonly();
  readonly isAuthenticated = computed(() => !!this._token());
  /** Admins can create/edit/cancel/ship; everyone else is read-only. */
  readonly isAdmin = computed(() => this._role() === 'Admin');

  /** Raw token for the HTTP interceptor (not reactive). */
  get currentToken(): string | null {
    return this._token();
  }

  login(username: string, password: string): Observable<AuthResult> {
    return this.http.post<AuthResult>(`${this.url}/login`, { username, password }).pipe(
      tap((res) => {
        localStorage.setItem(TOKEN_KEY, res.token);
        localStorage.setItem(USER_KEY, res.username);
        localStorage.setItem(ROLE_KEY, res.role);
        this._token.set(res.token);
        this._username.set(res.username);
        this._role.set(res.role);
      })
    );
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(ROLE_KEY);
    this._token.set(null);
    this._username.set(null);
    this._role.set(null);
  }
}
