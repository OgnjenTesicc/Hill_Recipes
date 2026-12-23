import { inject, Service, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { NavigationEnd, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter, Observable, tap } from 'rxjs';

import { API_URL } from '../api';
import { AuthService } from './auth';
import { NotificationSocketService } from './notification-socket';
import { AppNotification } from '../../shared/models/notification';

@Service()
export class NotificationService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private router = inject(Router);
  private socket = inject(NotificationSocketService);

  // Number of unread notifications of the logged in user, shown in the navigation.
  readonly unreadCount = signal(0);

  constructor() {
    // The number is loaded again on every page change and when a new notification arrives.
    this.router.events
      .pipe(
        filter(event => event instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe(() => this.refreshUnreadCount());
    this.socket.received.pipe(takeUntilDestroyed()).subscribe(() => this.refreshUnreadCount());
    this.refreshUnreadCount();
  }

  // All notifications of the logged in user, the newest first.
  getNotifications(): Observable<AppNotification[]> {
    return this.http.get<AppNotification[]>(`${API_URL}/notifications`);
  }

  // Marks one notification as read (true) or unread (false). The number in the
  // navigation is loaded again after the change.
  setRead(id: number, read: boolean): Observable<AppNotification> {
    return this.http
      .put<AppNotification>(`${API_URL}/notifications/${id}/read`, { read })
      .pipe(tap(() => this.refreshUnreadCount()));
  }

  refreshUnreadCount(): void {
    if (!this.auth.isLoggedIn()) {
      this.unreadCount.set(0);
      return;
    }
    this.http.get<{ count: number }>(`${API_URL}/notifications/unread-count`).subscribe({
      next: response => this.unreadCount.set(response.count),
      // The old number stays if the server cannot be reached.
      error: () => undefined,
    });
  }
}
