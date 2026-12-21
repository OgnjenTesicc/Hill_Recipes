import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { MatSnackBar } from '@angular/material/snack-bar';

import { NotificationSocketService, WS_URL } from './notification-socket';
import { API_URL } from '../api';

class FakeSocket {
  static instances: FakeSocket[] = [];
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: (() => void) | null = null;
  closed = false;

  constructor(public url: string) {
    FakeSocket.instances.push(this);
  }

  close(): void {
    this.closed = true;
    this.onclose?.();
  }
}

function makeToken(exp: number): string {
  return `header.${btoa(JSON.stringify({ sub: 'ana', exp }))}.signature`;
}

describe('NotificationSocketService', () => {
  let service: NotificationSocketService;
  let snackBar: { open: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    localStorage.clear();
    FakeSocket.instances = [];
    vi.stubGlobal('WebSocket', FakeSocket);
    snackBar = { open: vi.fn(() => ({ onAction: () => of(undefined) })) };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: MatSnackBar, useValue: snackBar },
      ],
    });
    service = TestBed.inject(NotificationSocketService);
  });

  afterEach(() => {
    service.disconnect();
    vi.unstubAllGlobals();
  });

  function login(): void {
    localStorage.setItem('token', makeToken(Math.floor(Date.now() / 1000) + 3600));
  }

  it('does not connect when the user is not logged in', () => {
    service.sync();
    expect(FakeSocket.instances.length).toBe(0);
  });

  it('connects with the token when the user is logged in', () => {
    login();
    service.sync();
    expect(FakeSocket.instances.length).toBe(1);
    expect(FakeSocket.instances[0].url.startsWith(`${WS_URL}?token=`)).toBe(true);
  });

  it('does not open a second connection', () => {
    login();
    service.sync();
    service.sync();
    expect(FakeSocket.instances.length).toBe(1);
  });

  it('closes the connection when the user is no longer logged in', () => {
    login();
    service.sync();
    localStorage.clear();
    service.sync();
    expect(FakeSocket.instances[0].closed).toBe(true);
  });

  it('shows a snackbar for a new notification', () => {
    login();
    service.sync();
    FakeSocket.instances[0].onmessage?.({
      data: JSON.stringify({ id: 1, type: 'GENERAL', message: 'Zdravo', createdAt: '', read: false }),
    });
    expect(snackBar.open).toHaveBeenCalledWith('Zdravo', 'OK', expect.any(Object));
  });

  it('passes a new notification on to the pages that listen', () => {
    const received: string[] = [];
    service.received.subscribe(notification => received.push(notification.message));
    login();
    service.sync();
    FakeSocket.instances[0].onmessage?.({
      data: JSON.stringify({ id: 2, type: 'REPORT', message: 'Prijava', createdAt: '', read: false }),
    });
    expect(received).toEqual(['Prijava']);
  });

  it('ignores a message that is not valid JSON', () => {
    login();
    service.sync();
    expect(() => FakeSocket.instances[0].onmessage?.({ data: 'not json' })).not.toThrow();
    expect(snackBar.open).not.toHaveBeenCalled();
  });

  it('tries to reconnect after the connection is lost', () => {
    vi.useFakeTimers();
    try {
      login();
      service.sync();
      FakeSocket.instances[0].onclose?.();
      vi.advanceTimersByTime(5000);
      expect(FakeSocket.instances.length).toBe(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('offers to open the page of a notification and marks it as read', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const httpMock = TestBed.inject(HttpTestingController);
    login();
    service.sync();

    FakeSocket.instances[0].onmessage?.({
      data: JSON.stringify({ id: 2, type: 'REPORT', message: 'Prijava', createdAt: '', read: false }),
    });

    expect(snackBar.open).toHaveBeenCalledWith('Prijava', 'Otvori', expect.any(Object));
    const req = httpMock.expectOne(`${API_URL}/notifications/2/read`);
    expect(req.request.body).toEqual({ read: true });
    req.flush({});
    expect(navigate).toHaveBeenCalledWith('/reports', { onSameUrlNavigation: 'reload' });
  });
});
