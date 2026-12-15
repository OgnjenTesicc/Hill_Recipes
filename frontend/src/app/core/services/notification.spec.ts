import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';

import { NotificationService } from './notification';
import { NotificationSocketService } from './notification-socket';
import { API_URL } from '../api';

function login(): void {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  localStorage.setItem('token', `header.${btoa(JSON.stringify({ sub: 'ana', exp }))}.signature`);
}

describe('NotificationService', () => {
  let service: NotificationService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: MatSnackBar, useValue: { open: vi.fn() } },
      ],
    });
    service = TestBed.inject(NotificationService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('loads the notifications of the logged in user', () => {
    service.getNotifications().subscribe(list => {
      expect(list.length).toBe(1);
      expect(list[0].message).toBe('Zdravo');
    });

    const req = httpMock.expectOne(`${API_URL}/notifications`);
    expect(req.request.method).toBe('GET');
    req.flush([
      { id: 1, type: 'GENERAL', message: 'Zdravo', createdAt: '2026-12-14T10:00:00', read: false },
    ]);
  });

  it('keeps the number at zero and sends nothing when the user is not logged in', () => {
    service.refreshUnreadCount();

    expect(service.unreadCount()).toBe(0);
    httpMock.expectNone(`${API_URL}/notifications/unread-count`);
  });

  it('loads the number of unread notifications', () => {
    login();

    service.refreshUnreadCount();

    const req = httpMock.expectOne(`${API_URL}/notifications/unread-count`);
    expect(req.request.method).toBe('GET');
    req.flush({ count: 4 });
    expect(service.unreadCount()).toBe(4);
  });

  it('keeps the old number when the server cannot be reached', () => {
    login();
    service.refreshUnreadCount();
    httpMock.expectOne(`${API_URL}/notifications/unread-count`).flush({ count: 2 });

    service.refreshUnreadCount();
    httpMock
      .expectOne(`${API_URL}/notifications/unread-count`)
      .flush('error', { status: 500, statusText: 'Server Error' });

    expect(service.unreadCount()).toBe(2);
  });

  it('loads the number again when a new notification arrives', () => {
    login();

    TestBed.inject(NotificationSocketService).received.next({
      id: 9,
      type: 'GENERAL',
      message: 'Nova poruka',
      createdAt: '2026-12-14T10:00:00',
      read: false,
    });

    httpMock.expectOne(`${API_URL}/notifications/unread-count`).flush({ count: 1 });
    expect(service.unreadCount()).toBe(1);
  });

  it('marks a notification as read and loads the number again', () => {
    login();

    service.setRead(7, true).subscribe(notification => {
      expect(notification.read).toBe(true);
    });

    const req = httpMock.expectOne(`${API_URL}/notifications/7/read`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ read: true });
    req.flush({ id: 7, type: 'GENERAL', message: 'Zdravo', createdAt: '2026-12-14T10:00:00', read: true });

    httpMock.expectOne(`${API_URL}/notifications/unread-count`).flush({ count: 0 });
    expect(service.unreadCount()).toBe(0);
  });

  it('marks a notification as unread', () => {
    login();

    service.setRead(7, false).subscribe();

    const req = httpMock.expectOne(`${API_URL}/notifications/7/read`);
    expect(req.request.body).toEqual({ read: false });
    req.flush({ id: 7, type: 'GENERAL', message: 'Zdravo', createdAt: '2026-12-14T10:00:00', read: false });

    httpMock.expectOne(`${API_URL}/notifications/unread-count`).flush({ count: 1 });
    expect(service.unreadCount()).toBe(1);
  });
});
