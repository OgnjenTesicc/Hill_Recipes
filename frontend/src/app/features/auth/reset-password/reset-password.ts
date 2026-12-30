import { Component, DestroyRef, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { AuthService } from '../../../core/services/auth';
import { matchesPassword, passwordStrength } from '../auth-validators';
import { errorMessage } from '../error-message';
import { firstMessage, shouldShowError } from '../form-messages';

type Field = 'newPassword' | 'confirmPassword';

const MESSAGES: Record<Field, Record<string, string>> = {
  newPassword: {
    required: 'Nova lozinka je obavezna.',
    passwordWeak: 'Lozinka mora imati najmanje 8 znakova, veliko i malo slovo i broj.',
    passwordTooLong: 'Nova lozinka je predugačka.'
  },
  confirmPassword: {
    required: 'Ponovite novu lozinku.',
    passwordsMismatch: 'Lozinke se ne poklapaju.'
  }
};

@Component({
  // eslint-disable-next-line @angular-eslint/prefer-standalone
  standalone: false,
  selector: 'app-reset-password',
  templateUrl: './reset-password.html',
  styleUrl: '../auth-layout.css'
})
export class ResetPassword {

  private auth = inject(AuthService);
  private formBuilder = inject(FormBuilder);
  private destroyRef = inject(DestroyRef);

  readonly token = inject(ActivatedRoute).snapshot.queryParamMap.get('token');
  readonly submitting = signal(false);
  readonly reset = signal(false);
  readonly serverError = signal('');

  readonly form = this.formBuilder.nonNullable.group({
    newPassword: ['', [
      Validators.required,
      passwordStrength(),
      control => new TextEncoder().encode(control.value).length > 72
        ? { passwordTooLong: true }
        : null
    ]],
    confirmPassword: ['', [
      Validators.required,
      matchesPassword('newPassword')
    ]]
  });

  constructor() {
    this.form.controls.newPassword.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.form.controls.confirmPassword.updateValueAndValidity();
      });
  }

  showError(field: Field): boolean {
    return shouldShowError(this.form.controls[field]);
  }

  errorFor(field: Field): string {
    return firstMessage(this.form.controls[field], MESSAGES[field]);
  }

  submit(): void {
    if (!this.token || this.submitting() || this.reset()) {
      return;
    }

    this.serverError.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);

    this.auth.resetPassword(this.token, this.form.controls.newPassword.value)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.form.reset();
          this.reset.set(true);
        },
        error: (error: HttpErrorResponse) => {
          this.submitting.set(false);

          if (error.status === 400 && typeof error.error === 'string' && error.error) {
            this.serverError.set(error.error);
          } else {
            this.serverError.set(errorMessage(
              error, 'Resetovanje lozinke nije uspelo. Pokušajte ponovo.'
            ));
          }
        }
      });
  }
}
