import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { ReactiveFormsModule } from '@angular/forms';
import { provideRouter, RouterModule } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { ChangePassword } from './change-password';
import { ProfileService } from '../../../core/services/profile';

describe('ChangePassword', () => {

  let component: ChangePassword;
  let fixture: ComponentFixture<ChangePassword>;

  const profileServiceMock = {
    changePassword: vi.fn()
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    profileServiceMock.changePassword.mockReturnValue(of(undefined));

    await TestBed.configureTestingModule({
      declarations: [ChangePassword],
      imports: [ReactiveFormsModule, RouterModule],
      providers: [
        provideRouter([]),
        { provide: ProfileService, useValue: profileServiceMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ChangePassword);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
  });

  function fillValidForm(): void {
    component.form.setValue({
      oldPassword: 'OldPassword123',
      newPassword: 'NewPassword456',
      confirmPassword: 'NewPassword456'
    });
  }

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should reject an empty form', () => {
    component.submit();

    expect(component.form.invalid).toBe(true);
    expect(profileServiceMock.changePassword).not.toHaveBeenCalled();
  });

  it('should reject weak passwords', () => {
    fillValidForm();
    component.form.controls.newPassword.setValue('weakpass');
    component.form.controls.confirmPassword.setValue('weakpass');
    component.submit();

    expect(component.form.controls.newPassword.hasError('passwordWeak')).toBe(true);
    expect(profileServiceMock.changePassword).not.toHaveBeenCalled();
  });

  it('should reject passwords longer than 72 bytes', () => {
    const password = 'Aa1' + 'č'.repeat(35);

    fillValidForm();
    component.form.controls.newPassword.setValue(password);
    component.form.controls.confirmPassword.setValue(password);
    component.submit();

    expect(component.form.controls.newPassword.hasError('passwordTooLong')).toBe(true);
    expect(profileServiceMock.changePassword).not.toHaveBeenCalled();
  });

  it('should invalidate confirmation when the new password changes', () => {
    fillValidForm();
    expect(component.form.valid).toBe(true);

    component.form.controls.newPassword.setValue('AnotherPassword789');
    component.submit();

    expect(component.form.controls.confirmPassword.hasError('passwordsMismatch')).toBe(true);
    expect(profileServiceMock.changePassword).not.toHaveBeenCalled();
  });

  it('should submit valid passwords and show confirmation', () => {
    fillValidForm();
    component.submit();
    fixture.detectChanges();

    expect(profileServiceMock.changePassword)
      .toHaveBeenCalledWith('OldPassword123', 'NewPassword456');

    expect(component.success()).toBe('Lozinka je uspešno promenjena.');
    expect(fixture.nativeElement.querySelector('.success-message').textContent)
      .toContain('Lozinka je uspešno promenjena.');

    expect(component.form.getRawValue()).toEqual({
      oldPassword: '',
      newPassword: '',
      confirmPassword: ''
    });

    expect(component.saving()).toBe(false);
  });

  it('should show the server error for an incorrect old password', () => {
    profileServiceMock.changePassword.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        status: 400,
        error: 'Stara lozinka nije ispravna.'
      }))
    );

    fillValidForm();
    component.submit();

    expect(component.error()).toBe('Stara lozinka nije ispravna.');
    expect(component.success()).toBe('');
    expect(component.saving()).toBe(false);
  });

  it('should prevent duplicate submissions while saving', () => {
    const result = new Subject<void>();
    profileServiceMock.changePassword.mockReturnValue(result.asObservable());

    fillValidForm();
    component.submit();
    component.submit();

    expect(component.saving()).toBe(true);
    expect(profileServiceMock.changePassword).toHaveBeenCalledTimes(1);

    result.next();
    result.complete();
    expect(component.saving()).toBe(false);
  });
});
