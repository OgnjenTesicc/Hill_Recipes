import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { API_URL } from '../api';
import { AuthService } from './auth';

function makeToken(payload: object): string {
  return `header.${btoa(JSON.stringify(payload))}.signature`;
}

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('requests a password reset by email', () => {
    let completed = false;
    service.forgotPassword('user@test.local').subscribe({
      complete: () => { completed = true; }
    });

    const request = http.expectOne(`${API_URL}/auth/forgot-password`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ email: 'user@test.local' });
    request.flush(null, { status: 204, statusText: 'No Content' });

    expect(completed).toBe(true);
  });

  it('sends the token and new password', () => {
    let completed = false;
    service.resetPassword('reset-token', 'NewPassword456').subscribe({
      complete: () => { completed = true; }
    });

    const request = http.expectOne(`${API_URL}/auth/reset-password`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      token: 'reset-token', newPassword: 'NewPassword456'
    });
    request.flush(null, { status: 204, statusText: 'No Content' });

    expect(completed).toBe(true);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('is not logged in without a token', () => {
    expect(service.isLoggedIn()).toBe(false);
  });

  it('is logged in with a token that has not expired', () => {
    const exp = Math.floor(Date.now() / 1000) + 3600;
    localStorage.setItem('token', makeToken({ exp }));
    expect(service.isLoggedIn()).toBe(true);
  });

  it('is not logged in with an expired token', () => {
    const exp = Math.floor(Date.now() / 1000) - 60;
    localStorage.setItem('token', makeToken({ exp }));
    expect(service.isLoggedIn()).toBe(false);
  });
});
