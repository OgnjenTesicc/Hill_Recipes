import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { NavigationEnd, Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, filter, of, Subject } from 'rxjs';

import { API_URL } from '../api';
import { AuthService } from './auth';
import { notificationTarget } from './notification-target';
import { AppNotification } from '../../shared/models/notification';

export const WS_URL = 'ws://localhost:8080/ws/notifications';

const RETRY_DELAY_MS = 5000;
const SNACKBAR_DURATION_MS = 5000;

@Service()
export class NotificationSocketService {
  private auth = inject(AuthService);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);
  private http = inject(HttpClient);

  // Every notification that arrives, for the pages that show or count them.
  readonly received = new Subject<AppNotification>();

  private socket: WebSocket | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.router.events
      .pipe(
        filter(event => event instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe(() => this.sync());
  }

  // Opens the connection for a logged in user and closes it otherwise.
  sync(): void {
    if (this.auth.isLoggedIn()) {
      this.connect();
    } else {
      this.disconnect();
    }
  }

  connect(): void {
    const token = this.auth.getToken();
    if (!token || this.socket) {
      return;
    }
    this.clearRetry();
    try {
      const socket = new WebSocket(`${WS_URL}?token=${encodeURIComponent(token)}`);
      socket.onmessage = event => this.handleMessage(event.data);
      socket.onclose = () => this.handleClose(socket);
      socket.onerror = () => socket.close();
      this.socket = socket;
    } catch {
      this.socket = null;
      this.scheduleRetry();
    }
  }

  disconnect(): void {
    this.clearRetry();
    const socket = this.socket;
    this.socket = null;
    if (socket) {
      socket.onclose = null;
      socket.close();
    }
  }

  private handleMessage(data: unknown): void {
    if (typeof data !== 'string') {
      return;
    }
    try {
      const notification = JSON.parse(data) as AppNotification;
      if (typeof notification.message === 'string' && notification.message !== '') {
        this.showSnackBar(notification);
        this.received.next(notification);
      }
    } catch {
      // ignore messages that are not valid JSON
    }
  }

  // The short message has the button "Otvori" when the notification has a page.
  private showSnackBar(notification: AppNotification): void {
    const target = notificationTarget(notification.type, this.auth.isAdmin(), notification.targetId);
    const ref = this.snackBar.open(notification.message, target ? 'Otvori' : 'OK', {
      duration: SNACKBAR_DURATION_MS,
    });
    if (target) {
      ref.onAction().subscribe(() => this.open(notification, target));
    }
  }

  // Marks the notification as read and opens its page, also when marking fails.
  private open(notification: AppNotification, target: string): void {
    this.http
      .put(`${API_URL}/notifications/${notification.id}/read`, { read: true })
      .pipe(catchError(() => of(null)))
      .subscribe(() => void this.router.navigateByUrl(target, { onSameUrlNavigation: 'reload' }));
  }

  private handleClose(closed: WebSocket): void {
    if (this.socket !== closed) {
      return;
    }
    this.socket = null;
    this.scheduleRetry();
  }

  private scheduleRetry(): void {
    this.clearRetry();
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      this.sync();
    }, RETRY_DELAY_MS);
  }

  private clearRetry(): void {
    if (this.retryTimer !== null) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
  }
}
