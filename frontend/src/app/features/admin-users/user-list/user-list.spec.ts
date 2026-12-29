import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter, RouterLink } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { UserList } from './user-list';
import { AdminUserService } from '../../../core/services/admin-user';
import { AdminUser } from '../../../shared/models/admin-user';

describe('UserList', () => {
  let fixture: ComponentFixture<UserList>;
  let component: UserList;

  const petar: AdminUser = {
    id: 11, username: 'petar', email: 'petar@test.local', role: 'USER', active: true
  };
  const admin: AdminUser = {
    id: 8, username: 'admin', email: 'admin@test.local', role: 'ADMIN', active: true
  };
  const inactive: AdminUser = {
    id: 12, username: 'inactive', email: 'inactive@test.local', role: null, active: false
  };

  const service = { getUsers: vi.fn(), assignAdminRole: vi.fn() };
  const dialog = { open: vi.fn() };

  beforeEach(async () => {
    vi.resetAllMocks();
    service.getUsers.mockReturnValue(of([petar, admin, inactive]));
    service.assignAdminRole.mockReturnValue(of({ ...petar, role: 'ADMIN' }));
    dialog.open.mockReturnValue({ afterClosed: () => of(true) });

    await TestBed.configureTestingModule({
      declarations: [UserList],
      imports: [RouterLink],
      providers: [
        provideRouter([]),
        { provide: AdminUserService, useValue: service },
        { provide: MatDialog, useValue: dialog }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(UserList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => fixture.destroy());

  it('loads users in a table', () => {
    expect(service.getUsers).toHaveBeenCalledTimes(1);
    expect(component.visibleUsers().length).toBe(3);
    expect(fixture.nativeElement.querySelectorAll('tbody tr').length).toBe(3);
    expect(fixture.nativeElement.textContent).toContain('petar@test.local');
    expect(fixture.nativeElement.querySelectorAll('.promote-button').length).toBe(1);
  });

  it('searches users and resets the page', () => {
    component.setSearch('PETAR@TEST.LOCAL');
    expect(component.visibleUsers()).toEqual([petar]);
    expect(component.pageIndex()).toBe(0);
  });

  it('sorts by username in both directions', () => {
    expect(component.visibleUsers().map(user => user.username))
      .toEqual(['admin', 'inactive', 'petar']);

    component.sortBy('username');

    expect(component.visibleUsers().map(user => user.username))
      .toEqual(['petar', 'inactive', 'admin']);
  });

  it('paginates and returns to the first page after a search', () => {
    component.users.set(Array.from({ length: 12 }, (_, index) => ({
      ...petar, id: index + 1, username: `user${index + 1}`
    })));
    expect(component.visibleUsers().length).toBe(10);

    component.nextPage();

    expect(component.visibleUsers().length).toBe(2);
    expect(component.pageIndex()).toBe(1);

    component.setSearch('user12');
    expect(component.pageIndex()).toBe(0);
    expect(component.visibleUsers().length).toBe(1);
  });

  it('assigns the role after confirmation and updates the row', () => {
    component.promote(petar);
    fixture.detectChanges();

    expect(dialog.open).toHaveBeenCalledTimes(1);
    expect(service.assignAdminRole).toHaveBeenCalledWith(11);
    expect(component.users().find(user => user.id === 11)?.role).toBe('ADMIN');
    expect(component.success()).toBe('Administratorska uloga je uspešno dodeljena.');
    expect(fixture.nativeElement.querySelectorAll('.promote-button').length).toBe(0);
  });

  it('does not assign the role when confirmation is cancelled', () => {
    dialog.open.mockReturnValue({ afterClosed: () => of(false) });
    component.promote(petar);

    expect(service.assignAdminRole).not.toHaveBeenCalled();
    expect(component.busyUserId()).toBeNull();
    expect(component.users().find(user => user.id === 11)?.role).toBe('USER');
  });

  it('does not promote an existing administrator or an inactive user', () => {
    component.promote(admin);
    component.promote(inactive);

    expect(dialog.open).not.toHaveBeenCalled();
    expect(service.assignAdminRole).not.toHaveBeenCalled();
  });

  it('shows an error when assigning the role fails', () => {
    service.assignAdminRole.mockReturnValue(
      throwError(() => ({ error: 'Nalog korisnika nije aktiviran.' }))
    );
    component.promote(petar);

    expect(component.error()).toBe('Nalog korisnika nije aktiviran.');
    expect(component.users().find(user => user.id === 11)?.role).toBe('USER');
    expect(component.busyUserId()).toBeNull();
  });

  it('prevents duplicate assignment while the request is pending', () => {
    const result = new Subject<AdminUser>();
    service.assignAdminRole.mockReturnValue(result.asObservable());

    component.promote(petar);
    component.promote(petar);

    expect(service.assignAdminRole).toHaveBeenCalledTimes(1);
    expect(component.busyUserId()).toBe(11);

    result.next({ ...petar, role: 'ADMIN' });
    result.complete();

    expect(component.busyUserId()).toBeNull();
  });

  it('shows an error when the users cannot be loaded', () => {
    service.getUsers.mockReturnValue(throwError(() => new Error('fail')));
    component.loadUsers();

    expect(component.error()).toBe('Korisnike trenutno nije moguće učitati.');
    expect(component.users()).toEqual([]);
    expect(component.loading()).toBe(false);
  });
});
