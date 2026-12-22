import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';

import { AuthService } from '../../../core/services/auth';
import { NotificationService } from '../../../core/services/notification';
import { notificationTarget } from '../../../core/services/notification-target';
import { NotificationSocketService } from '../../../core/services/notification-socket';
import {
  ADMIN_NOTIFICATION_KINDS,
  AppNotification,
  NOTIFICATION_TYPE_LABELS,
  USER_NOTIFICATION_KINDS,
} from '../../../shared/models/notification';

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
  private snackBar = inject(MatSnackBar);
  private auth = inject(AuthService);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  readonly notifications = signal<AppNotification[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  // Id of the notification whose status is being changed right now (disables its button).
  readonly updatingId = signal<number | null>(null);

  readonly typeLabels = NOTIFICATION_TYPE_LABELS;
  // The administrator and the regular user get their own view of the page.
  readonly isAdmin = this.auth.isAdmin();
  readonly kinds = this.isAdmin ? ADMIN_NOTIFICATION_KINDS : USER_NOTIFICATION_KINDS;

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

  // The page the notification leads to, or null when it has none.
  target(notification: AppNotification): string | null {
    return notificationTarget(notification.type, this.auth.isAdmin(), notification.targetId);
  }

  // Opens the page of the notification. An unread notification is marked as read
  // first; the page opens also when marking fails.
  open(notification: AppNotification, target: string): void {
    if (notification.read) {
      void this.router.navigateByUrl(target, { onSameUrlNavigation: 'reload' });
      return;
    }
    const go = () => void this.router.navigateByUrl(target, { onSameUrlNavigation: 'reload' });
    this.notificationService.setRead(notification.id, true).subscribe({ next: go, error: go });
  }

  // Marks the notification as read if it is unread and as unread if it is read.
  toggleRead(notification: AppNotification): void {
    if (this.updatingId() !== null) {
      return;
    }

    this.updatingId.set(notification.id);
    this.notificationService
      .setRead(notification.id, !notification.read)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: updated => {
          this.notifications.update(list =>
            list.map(item => (item.id === updated.id ? updated : item)),
          );
          this.updatingId.set(null);
        },
        error: () => {
          this.updatingId.set(null);
          this.snackBar.open('Status obaveštenja nije moguće promeniti. Pokušajte ponovo.', 'U redu', {
            duration: 5000,
          });
        },
      });
  }
}
