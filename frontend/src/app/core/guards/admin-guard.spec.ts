import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { ActivatedRouteSnapshot, CanActivateFn, provideRouter, RouterStateSnapshot, UrlTree } from '@angular/router';
import { adminGuard } from './admin-guard';

describe('adminGuard', () => {
  const executeGuard: CanActivateFn = (...guardParameters) =>
    TestBed.runInInjectionContext(() => adminGuard(...guardParameters));

  const route = {} as ActivatedRouteSnapshot;
  const state = { url: '/admin' } as RouterStateSnapshot;

  const saveToken = (role: string) => {
    const exp = Math.floor(Date.now() / 1000) + 3600;
    localStorage.setItem('token', `h.${btoa(JSON.stringify({ exp, role }))}.s`);
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideRouter([])],
    });
  });

  it('redirects to login without a token', () => {
    const result = executeGuard(route, state);
    expect(result instanceof UrlTree).toBe(true);
    expect((result as UrlTree).toString()).toContain('/auth/login');
  });

  it('sends a regular user away from the admin area', () => {
    saveToken('USER');
    const result = executeGuard(route, state);
    expect(result instanceof UrlTree).toBe(true);
    expect((result as UrlTree).toString()).toBe('/search');
  });

  it('lets an administrator through', () => {
    saveToken('ADMIN');
    expect(executeGuard(route, state)).toBe(true);
  });
});
