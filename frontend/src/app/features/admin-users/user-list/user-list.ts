import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { MatDialog } from '@angular/material/dialog';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter, finalize, switchMap } from 'rxjs';

import { AdminUserService } from '../../../core/services/admin-user';
import { AdminUser } from '../../../shared/models/admin-user';
import { ConfirmDialog, ConfirmDialogData } from '../../../shared/confirm-dialog/confirm-dialog';

type SortKey = 'username' | 'email' | 'role' | 'active';

@Component({
  // eslint-disable-next-line @angular-eslint/prefer-standalone
  standalone: false,
  selector: 'app-user-list',
  templateUrl: './user-list.html',
  styleUrl: './user-list.css'
})
export class UserList {

  private service = inject(AdminUserService);
  private dialog = inject(MatDialog);
  private destroyRef = inject(DestroyRef);

  readonly users = signal<AdminUser[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly success = signal('');
  readonly busyUserId = signal<number | null>(null);

  readonly search = signal('');
  readonly sortKey = signal<SortKey>('username');
  readonly sortDirection = signal<'asc' | 'desc'>('asc');
  readonly pageIndex = signal(0);
  readonly pageSize = 10;

  readonly filteredUsers = computed(() => {
    const query = this.search().trim().toLocaleLowerCase();
    const direction = this.sortDirection() === 'asc' ? 1 : -1;
    const key = this.sortKey();

    return this.users()
      .filter(user => [
        user.username,
        user.email,
        this.roleLabel(user),
        this.statusLabel(user)
      ].some(value => value.toLocaleLowerCase().includes(query)))
      .sort((left, right) =>
        direction * this.sortValue(left, key).localeCompare(
          this.sortValue(right, key), 'sr-Latn', { sensitivity: 'base' }
        )
      );
  });

  readonly pageCount = computed(() =>
    Math.max(1, Math.ceil(this.filteredUsers().length / this.pageSize))
  );

  readonly visibleUsers = computed(() => {
    const start = this.pageIndex() * this.pageSize;
    return this.filteredUsers().slice(start, start + this.pageSize);
  });

  constructor() {
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading.set(true);
    this.error.set('');
    this.service.getUsers()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: users => {
          this.users.set(users);
          this.pageIndex.set(0);
          this.loading.set(false);
        },
        error: () => {
          this.users.set([]);
          this.loading.set(false);
          this.error.set('Korisnike trenutno nije moguće učitati.');
        }
      });
  }

  roleLabel(user: AdminUser): string {
    if (user.role === 'ADMIN') {
      return 'Administrator';
    }
    if (user.role === 'USER') {
      return 'Korisnik';
    }
    return 'Nije dodeljena';
  }

  statusLabel(user: AdminUser): string {
    return user.active ? 'Aktivan' : 'Nije aktiviran';
  }

  setSearch(value: string): void {
    this.search.set(value);
    this.pageIndex.set(0);
  }

  sortBy(key: SortKey): void {
    if (this.sortKey() === key) {
      this.sortDirection.update(direction => direction === 'asc' ? 'desc' : 'asc');
    } else {
      this.sortKey.set(key);
      this.sortDirection.set('asc');
    }
    this.pageIndex.set(0);
  }

  sortIndicator(key: SortKey): string {
    return this.sortKey() === key ? (this.sortDirection() === 'asc' ? '↑' : '↓') : '';
  }

  ariaSort(key: SortKey): 'ascending' | 'descending' | 'none' {
    if (this.sortKey() !== key) {
      return 'none';
    }
    return this.sortDirection() === 'asc' ? 'ascending' : 'descending';
  }

  previousPage(): void {
    this.pageIndex.update(index => Math.max(0, index - 1));
  }

  nextPage(): void {
    this.pageIndex.update(index => Math.min(this.pageCount() - 1, index + 1));
  }

  canPromote(user: AdminUser): boolean {
    return user.active && user.role !== 'ADMIN';
  }

  promote(user: AdminUser): void {
    if (!this.canPromote(user) || this.busyUserId() !== null) {
      return;
    }

    this.busyUserId.set(user.id);
    this.error.set('');
    this.success.set('');

    const data: ConfirmDialogData = {
      title: 'Dodela administratorske uloge',
      message: `Da li želite da korisniku „${user.username}“ dodelite administratorsku ulogu?`,
      confirmLabel: 'Dodeli ulogu',
      cancelLabel: 'Otkaži'
    };

    this.dialog.open(ConfirmDialog, { data })
      .afterClosed()
      .pipe(
        filter(confirmed => confirmed === true),
        switchMap(() => this.service.assignAdminRole(user.id)),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busyUserId.set(null))
      )
      .subscribe({
        next: updated => {
          this.users.update(users =>
            users.map(current => current.id === updated.id ? updated : current)
          );
          this.pageIndex.update(index => Math.min(index, this.pageCount() - 1));
          this.success.set('Administratorska uloga je uspešno dodeljena.');
        },
        error: (error: HttpErrorResponse) => {
          this.error.set(typeof error.error === 'string' && error.error
            ? error.error
            : 'Došlo je do greške pri dodeli administratorske uloge.');
        }
      });
  }

  private sortValue(user: AdminUser, key: SortKey): string {
    if (key === 'role') {
      return this.roleLabel(user);
    }
    if (key === 'active') {
      return this.statusLabel(user);
    }
    return user[key];
  }
}
