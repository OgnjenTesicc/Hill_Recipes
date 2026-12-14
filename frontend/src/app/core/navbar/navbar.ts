import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';

import { AuthService } from '../services/auth';
import { NotificationService } from '../services/notification';

@Component({
  imports: [RouterLink, RouterLinkActive],
  selector: 'app-navbar',
  styleUrl: './navbar.css',
  templateUrl: './navbar.html',
})
export class Navbar {
  protected readonly auth = inject(AuthService);
  private router = inject(Router);
  private notifications = inject(NotificationService);

  // Number of unread notifications, shown next to the bell.
  protected readonly unread = this.notifications.unreadCount;

  // Initials shown in the profile avatar (first two letters of the username).
  protected readonly initials = computed(() =>
    (this.auth.getUsername() ?? '?').slice(0, 2).toUpperCase()
  );

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/auth/login']);
  }
}
