import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { provideRouter, RouterLink } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { ForgotPassword } from './forgot-password';
import { AuthService } from '../../../core/services/auth';

describe('ForgotPassword', () => {

  let fixture: ComponentFixture<ForgotPassword>;
  let component: ForgotPassword;

  const auth = { forgotPassword: vi.fn() };

  beforeEach(async () => {
    vi.resetAllMocks();
    auth.forgotPassword.mockReturnValue(of(undefined));

    await TestBed.configureTestingModule({
      declarations: [ForgotPassword],
      imports: [ReactiveFormsModule, MatButtonModule, RouterLink],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: auth }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ForgotPassword);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => fixture.destroy());

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('rejects missing and invalid emails', () => {
    component.submit();
    component.form.controls.email.setValue('invalid');
    component.submit();

    expect(component.form.invalid).toBe(true);
    expect(auth.forgotPassword).not.toHaveBeenCalled();
  });

  it('shows the same generic success message after a request', () => {
    component.form.controls.email.setValue('unknown@test.local');
    component.submit();
    fixture.detectChanges();

    expect(auth.forgotPassword).toHaveBeenCalledWith('unknown@test.local');
    expect(component.sent()).toBe(true);
    expect(fixture.nativeElement.querySelector('.notice').textContent)
      .toContain('Ako postoji aktivan nalog');
  });

  it('shows an error when the request fails', () => {
    auth.forgotPassword.mockReturnValue(throwError(() => new Error('fail')));

    component.form.controls.email.setValue('user@test.local');
    component.submit();

    expect(component.serverError()).toBe('Zahtev trenutno nije moguće poslati. Pokušajte ponovo.');
    expect(component.sent()).toBe(false);
    expect(component.submitting()).toBe(false);
  });

  it('prevents duplicate requests while sending', () => {
    const pending = new Subject<void>();
    auth.forgotPassword.mockReturnValue(pending.asObservable());

    component.form.controls.email.setValue('user@test.local');
    component.submit();
    component.submit();

    expect(auth.forgotPassword).toHaveBeenCalledTimes(1);
    expect(component.submitting()).toBe(true);

    pending.next();
    pending.complete();

    expect(component.submitting()).toBe(false);
  });
});
