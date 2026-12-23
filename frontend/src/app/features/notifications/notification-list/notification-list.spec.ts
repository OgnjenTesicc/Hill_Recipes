import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';

import { NotificationList } from './notification-list';
import { AuthService } from '../../../core/services/auth';
import { NotificationService } from '../../../core/services/notification';
import { NotificationSocketService } from '../../../core/services/notification-socket';
import { AppNotification } from '../../../shared/models/notification';

describe('NotificationList', () => {
  let fixture: ComponentFixture<NotificationList>;

  const notificationService = { getNotifications: vi.fn(), setRead: vi.fn() };
  const snackBar = { open: vi.fn() };
  const auth = { isAdmin: vi.fn() };
  const router = { navigateByUrl: vi.fn() };
  const received = new Subject<AppNotification>();

  const notification = (id: number, message: string, read: boolean): AppNotification => ({
    id,
    type: 'REPORT',
    message,
    createdAt: '2026-12-14T10:30:00',
    read,
  });

  const setup = async (result: AppNotification[] | Error, admin = false) => {
    notificationService.getNotifications.mockReset();
    notificationService.setRead.mockReset();
    snackBar.open.mockReset();
    auth.isAdmin.mockReset().mockReturnValue(admin);
    router.navigateByUrl.mockReset();
    notificationService.getNotifications.mockReturnValue(
      result instanceof Error ? throwError(() => result) : of(result),
    );

    await TestBed.configureTestingModule({
      declarations: [NotificationList],
      providers: [
        { provide: NotificationService, useValue: notificationService },
        { provide: NotificationSocketService, useValue: { received } },
        { provide: MatSnackBar, useValue: snackBar },
        { provide: AuthService, useValue: auth },
        { provide: Router, useValue: router },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(NotificationList);
    await fixture.whenStable();
  };

  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';
  const items = () =>
    (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.notification');

  it('shows the notifications in the order received from the server', async () => {
    await setup([notification(2, 'Druga poruka', false), notification(1, 'Prva poruka', true)]);

    expect(items().length).toBe(2);
    expect(items()[0].textContent).toContain('Druga poruka');
    expect(items()[1].textContent).toContain('Prva poruka');
  });

  it('shows the user view with the description of each kind of notification', async () => {
    await setup([]);

    expect(text()).not.toContain('Administratorska obaveštenja');
    expect(text()).toContain('Rok trajanja');
    expect(text()).toContain('Namirnici uskoro ističe rok trajanja.');
  });

  it('shows the administrator view with reports and proposals only', async () => {
    await setup([], true);

    expect(text()).toContain('Administratorska obaveštenja');
    expect(text()).toContain('Nova prijava sadržaja koju treba obraditi.');
    expect(text()).not.toContain('Rok trajanja');
  });

  it('shows the type, the date and the time of a notification', async () => {
    await setup([notification(1, 'Prijava je prihvaćena', false)]);

    expect(text()).toContain('Prijava sadržaja');
    expect(text()).toContain('14.12.2026. 10:30');
  });

  it('makes unread notifications look different from read ones', async () => {
    await setup([notification(2, 'Nova', false), notification(1, 'Stara', true)]);

    expect(items()[0].classList).toContain('unread');
    expect(items()[0].textContent).toContain('Nepročitano');
    expect(items()[1].classList).not.toContain('unread');
    expect(items()[1].textContent).toContain('Pročitano');
  });

  it('shows a message when the user has no notifications', async () => {
    await setup([]);

    expect(text()).toContain('Nemate nijedno obaveštenje.');
    expect(items().length).toBe(0);
  });

  it('shows an error when the notifications cannot be loaded', async () => {
    await setup(new Error('fail'));

    expect(text()).toContain('Obaveštenja trenutno nije moguće učitati');
  });

  it('loads the list again when a new notification arrives', async () => {
    await setup([notification(1, 'Stara', true)]);
    notificationService.getNotifications.mockReturnValue(
      of([notification(2, 'Stigla odmah', false), notification(1, 'Stara', true)]),
    );

    received.next(notification(2, 'Stigla odmah', false));
    await fixture.whenStable();

    expect(items().length).toBe(2);
    expect(items()[0].textContent).toContain('Stigla odmah');
  });

  const buttons = () =>
    (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('.toggle-button');

  it('offers to mark an unread notification as read and a read one as unread', async () => {
    await setup([notification(2, 'Nova', false), notification(1, 'Stara', true)]);

    expect(buttons()[0].textContent).toContain('Označi kao pročitano');
    expect(buttons()[1].textContent).toContain('Označi kao nepročitano');
  });

  it('marks an unread notification as read and shows the change at once', async () => {
    await setup([notification(2, 'Nova', false)]);
    notificationService.setRead.mockReturnValue(of(notification(2, 'Nova', true)));

    buttons()[0].click();
    await fixture.whenStable();

    expect(notificationService.setRead).toHaveBeenCalledWith(2, true);
    expect(items()[0].classList).not.toContain('unread');
    expect(items()[0].textContent).toContain('Pročitano');
    expect(buttons()[0].textContent).toContain('Označi kao nepročitano');
  });

  it('marks a read notification as unread again', async () => {
    await setup([notification(1, 'Stara', true)]);
    notificationService.setRead.mockReturnValue(of(notification(1, 'Stara', false)));

    buttons()[0].click();
    await fixture.whenStable();

    expect(notificationService.setRead).toHaveBeenCalledWith(1, false);
    expect(items()[0].classList).toContain('unread');
  });

  it('keeps the status and shows a message when the change fails', async () => {
    await setup([notification(2, 'Nova', false)]);
    notificationService.setRead.mockReturnValue(throwError(() => new Error('fail')));

    buttons()[0].click();
    await fixture.whenStable();

    expect(items()[0].classList).toContain('unread');
    expect(snackBar.open.mock.calls[0][0]).toBe(
      'Status obaveštenja nije moguće promeniti. Pokušajte ponovo.',
    );
    expect(buttons()[0].disabled).toBe(false);
  });

  const link = () => (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.message-link');

  it('opens the page of an unread notification and marks it as read', async () => {
    await setup([notification(1, 'Prijava je prihvaćena', false)]);
    notificationService.setRead.mockReturnValue(of({ ...notification(1, 'Prijava je prihvaćena', true) }));

    link()!.click();

    expect(notificationService.setRead).toHaveBeenCalledWith(1, true);
    expect(router.navigateByUrl).toHaveBeenCalledWith('/reports', { onSameUrlNavigation: 'reload' });
  });

  it('opens the administrator page for an administrator', async () => {
    await setup([notification(1, 'Nova prijava', true)], true);

    link()!.click();

    expect(notificationService.setRead).not.toHaveBeenCalled();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/admin/reports', { onSameUrlNavigation: 'reload' });
  });

  it('opens the page also when marking as read fails', async () => {
    await setup([notification(1, 'Prijava', false)]);
    notificationService.setRead.mockReturnValue(throwError(() => new Error('fail')));

    link()!.click();

    expect(router.navigateByUrl).toHaveBeenCalledWith('/reports', { onSameUrlNavigation: 'reload' });
  });

  it('does not make a general notification a link', async () => {
    await setup([{ ...notification(1, 'Opšta poruka', false), type: 'GENERAL' }]);

    expect(link()).toBeNull();
    expect(text()).toContain('Opšta poruka');
  });
});
