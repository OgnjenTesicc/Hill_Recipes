import { inject, Service } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable, tap } from 'rxjs';

import { API_URL } from '../api';
import { LoginRequest, LoginResponse, RegisterRequest } from '../../shared/models/auth';

const TOKEN_KEY = 'token';

@Service()
export class AuthService {
  private http = inject(HttpClient);

  register(data: RegisterRequest): Observable<void> {
    return this.http
      .post(`${API_URL}/auth/register`, data, { responseType: 'text' })
      .pipe(map(() => undefined));
  }

  isUsernameAvailable(username: string): Observable<boolean> {
    const params = new HttpParams().set('username', username);
    return this.http.get<boolean>(`${API_URL}/auth/check-username`, { params });
  }

  isEmailAvailable(email: string): Observable<boolean> {
    const params = new HttpParams().set('email', email);
    return this.http.get<boolean>(`${API_URL}/auth/check-email`, { params });
  }

  activate(token: string): Observable<void> {
    const params = new HttpParams().set('token', token);
    return this.http
      .get(`${API_URL}/auth/activate`, { params, responseType: 'text' })
      .pipe(map(() => undefined));
  }

  login(data: LoginRequest): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${API_URL}/auth/login`, data)
      .pipe(tap(response => this.saveToken(response.token)));
  }

  getToken(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  }

  clearToken(): void {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      // storage not available
    }
  }

  getRole(): string | null {
    const token = this.getToken();
    if (!token) {
      return null;
    }
    const role = this.readPayload(token)?.['role'];
    return typeof role === 'string' ? role : null;
  }

  getUsername(): string | null {
    const token = this.getToken();
    if (!token) {
      return null;
    }
    const subject = this.readPayload(token)?.['sub'];
    return typeof subject === 'string' ? subject : null;
  }

  isAdmin(): boolean {
    return this.isLoggedIn() && this.getRole() === 'ADMIN';
  }

  logout(): void {
    this.clearToken();
  }

  isLoggedIn(): boolean {
    const token = this.getToken();
    if (!token) {
      return false;
    }
    const expiry = this.readExpiry(token);
    return expiry === undefined || expiry * 1000 > Date.now();
  }

  /** Returns the "role" claim of the token (USER or ADMIN), null if there is none. */
  getRole(): string | null {
    const token = this.getToken();
    if (!token) {
      return null;
    }
    try {
      const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const role = JSON.parse(atob(payload)).role;
      return typeof role === 'string' ? role : null;
    } catch {
      return null;
    }
  }

  isAdmin(): boolean {
    return this.isLoggedIn() && this.getRole() === 'ADMIN';
  }

  private saveToken(token: string): void {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {
      // storage not available
    }
  }

  // Returns the "exp" claim in seconds, undefined if the token has none.
  private readExpiry(token: string): number | undefined {
    const payload = this.readPayload(token);
    if (payload === null) {
      return 0;
    }
    const exp = payload['exp'];
    return typeof exp === 'number' ? exp : undefined;
  }

  private readPayload(token: string): Record<string, unknown> | null {
    try {
      const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(atob(payload));
    } catch {
      return null;
    }
  }
}
