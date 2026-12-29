import { Component, DestroyRef, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { ProfileService } from '../../../core/services/profile';
import { passwordStrength, matchesPassword } from '../../auth/auth-validators';
import { firstMessage, shouldShowError } from '../../auth/form-messages';

type Field = 'oldPassword' | 'newPassword' | 'confirmPassword';

const MESSAGES: Record<Field, Record<string, string>> = {
  oldPassword: {
    required: 'Stara lozinka je obavezna.'
  },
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
  selector: 'app-change-password',
  templateUrl: './change-password.html',
  styleUrl: './change-password.css'
})
export class ChangePassword {

  private profileService = inject(ProfileService);
  private formBuilder = inject(FormBuilder);
  private destroyRef = inject(DestroyRef);

  readonly saving = signal(false);
  readonly error = signal('');
  readonly success = signal('');

  readonly form = this.formBuilder.nonNullable.group({
    oldPassword: ['', Validators.required],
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

    if (this.saving()) {
      return;
    }

    this.error.set('');
    this.success.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);

    const { oldPassword, newPassword } = this.form.getRawValue();

    this.profileService.changePassword(oldPassword, newPassword)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.form.reset();
          this.success.set('Lozinka je uspešno promenjena.');
        },
        error: (error: HttpErrorResponse) => {
          this.saving.set(false);

          if (typeof error.error === 'string' && error.error) {
            this.error.set(error.error);
          } else {
            this.error.set('Došlo je do greške pri promeni lozinke.');
          }
        }
      });
  }
}
