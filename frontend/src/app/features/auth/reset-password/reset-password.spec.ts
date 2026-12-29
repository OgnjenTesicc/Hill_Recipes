import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { ActivatedRoute, convertToParamMap, provideRouter, RouterLink } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { ResetPassword } from './reset-password';
import { AuthService } from '../../../core/services/auth';

describe('ResetPassword', () => {

  let fixture: ComponentFixture<ResetPassword> | undefined;
  let component: ResetPassword;

  const auth = { resetPassword: vi.fn() };

  beforeEach(() => {
    vi.resetAllMocks();
    auth.resetPassword.mockReturnValue(of(undefined));
  });

  async function setup(token: string | null = 'valid-reset-token'): Promise<void> {

    await TestBed.configureTestingModule({
      declarations: [ResetPassword],
      imports: [ReactiveFormsModule, MatButtonModule, RouterLink],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: auth },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: convertToParamMap(token ? { token } : {})
            }
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ResetPassword);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  afterEach(() => {
    fixture?.destroy();
    fixture = undefined;
  });

  function fillForm(): void {
    component.form.setValue({
      newPassword: 'NewPassword456',
      confirmPassword: 'NewPassword456'
    });
  }

  it('reads the token from the URL', async () => {
    await setup();

    expect(component.token).toBe('valid-reset-token');
  });

  it('rejects a missing token before sending a request', async () => {
    await setup(null);

    fillForm();
    component.submit();

    expect(auth.resetPassword).not.toHaveBeenCalled();
    expect(fixture?.nativeElement.textContent).toContain('Nevažeći link');
  });

  it('rejects a weak password', async () => {
    await setup();

    component.form.setValue({
      newPassword: 'weak',
      confirmPassword: 'weak'
    });
    component.submit();

    expect(component.form.controls.newPassword.hasError('passwordWeak')).toBe(true);
    expect(auth.resetPassword).not.toHaveBeenCalled();
  });

  it('rejects a password longer than 72 bytes', async () => {
    await setup();

    const password = 'Aa1' + 'č'.repeat(35);
    component.form.setValue({
      newPassword: password,
      confirmPassword: password
    });
    component.submit();

    expect(component.form.controls.newPassword.hasError('passwordTooLong')).toBe(true);
    expect(auth.resetPassword).not.toHaveBeenCalled();
  });

  it('validates confirmation when the password changes', async () => {
    await setup();

    fillForm();
    expect(component.form.valid).toBe(true);

    component.form.controls.newPassword.setValue('AnotherPassword123');
    component.submit();

    expect(component.form.controls.confirmPassword.hasError('passwordsMismatch')).toBe(true);
    expect(auth.resetPassword).not.toHaveBeenCalled();
  });

  it('submits the new password and shows confirmation', async () => {
    await setup();

    fillForm();
    component.submit();
    fixture?.detectChanges();

    expect(auth.resetPassword).toHaveBeenCalledWith(
      'valid-reset-token', 'NewPassword456'
    );
    expect(component.reset()).toBe(true);
    expect(fixture?.nativeElement.textContent).toContain('Lozinka je promenjena');
    expect(component.form.getRawValue()).toEqual({
      newPassword: '',
      confirmPassword: ''
    });
  });

  it('shows a server message when the token is invalid or expired', async () => {
    await setup();

    auth.resetPassword.mockReturnValue(throwError(() => new HttpErrorResponse({
      status: 400,
      error: 'Link za resetovanje lozinke je nevažeći ili je istekao.'
    })));

    fillForm();
    component.submit();

    expect(component.serverError()).toBe('Link za resetovanje lozinke je nevažeći ili je istekao.');
    expect(component.reset()).toBe(false);
    expect(component.submitting()).toBe(false);
  });

  it('prevents duplicate submissions while saving', async () => {
    await setup();

    const pending = new Subject<void>();
    auth.resetPassword.mockReturnValue(pending.asObservable());

    fillForm();
    component.submit();
    component.submit();

    expect(auth.resetPassword).toHaveBeenCalledTimes(1);
    expect(component.submitting()).toBe(true);

    pending.next();
    pending.complete();

    expect(component.submitting()).toBe(false);
  });
});
