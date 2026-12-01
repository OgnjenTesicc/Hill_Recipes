import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';

import { Navbar } from './navbar';

function setToken(role: string, sub = 'marija'): void {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  localStorage.setItem('token', `header.${btoa(JSON.stringify({ role, sub, exp }))}.signature`);
}

describe('Navbar', () => {
  let fixture: ComponentFixture<Navbar>;

  async function create(): Promise<HTMLElement> {
    fixture = TestBed.createComponent(Navbar);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Navbar],
      providers: [provideRouter([]), provideHttpClient()],
    }).compileComponents();
  });

  it('shows the main navigation items from the design', async () => {
    setToken('USER');
    const el = await create();
    const text = el.querySelector('.navbar-links')?.textContent ?? '';
    for (const item of ['Početna', 'Recepti', 'Mapa', 'Moje namirnice', 'Liste za kupovinu']) {
      expect(text).toContain(item);
    }
  });

  it('hides the Admin item from regular users', async () => {
    setToken('USER');
    const el = await create();
    expect(el.querySelector('a.navbar-admin')).toBeNull();
  });

  it('shows the Admin item to administrators and links to /admin', async () => {
    setToken('ADMIN');
    const el = await create();
    const link = el.querySelector('a.navbar-admin');
    expect(link?.textContent).toContain('Admin');
    expect(link?.getAttribute('href')).toBe('/admin');
  });

  it('shows the user initials in the profile avatar', async () => {
    setToken('USER', 'marija');
    const el = await create();
    expect(el.querySelector('.navbar-avatar')?.textContent?.trim()).toBe('MA');
  });

  it('logs out and goes to the login page', async () => {
    setToken('USER');
    const el = await create();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    (el.querySelector('.navbar-logout') as HTMLButtonElement).click();

    expect(localStorage.getItem('token')).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/auth/login']);
  });
});
