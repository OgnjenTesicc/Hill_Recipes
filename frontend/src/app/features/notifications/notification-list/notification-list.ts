import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { NotificationService } from '../../../core/services/notification';
import { NotificationSocketService } from '../../../core/services/notification-socket';
import { AppNotification, NOTIFICATION_TYPE_LABELS } from '../../../shared/models/notification';

// "Obaveštenja" page: all notifications of the logged in user, the newest first.
// Read and unread notifications look different.
@Component({
  // eslint-disable-next-line @angular-eslint/prefer-standalone
  standalone: false,
  selector: 'app-notification-list',
  templateUrl: './notification-list.html',
  styleUrl: './notification-list.css',
})
export class NotificationList implements OnInit {
  private notificationService = inject(NotificationService);
  private socket = inject(NotificationSocketService);
  private destroyRef = inject(DestroyRef);

  readonly notifications = signal<AppNotification[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  readonly typeLabels = NOTIFICATION_TYPE_LABELS;

  ngOnInit(): void {
    this.load();
    // A notification that arrives while the page is open is added to the list.
    this.socket.received.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.load());
  }

  private load(): void {
    this.notificationService
      .getNotifications()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: notifications => {
          this.notifications.set(notifications);
          this.error.set('');
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Obaveštenja trenutno nije moguće učitati. Pokušajte ponovo.');
          this.loading.set(false);
        },
      });
  }
}
