import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { AuthService } from '../../../core/services/auth';
import { errorMessage } from '../error-message';
import { firstMessage, shouldShowError } from '../form-messages';

@Component({
  // eslint-disable-next-line @angular-eslint/prefer-standalone
  standalone: false,
  selector: 'app-forgot-password',
  templateUrl: './forgot-password.html',
  styleUrl: '../auth-layout.css'
})
export class ForgotPassword {

  private auth = inject(AuthService);
  private formBuilder = inject(FormBuilder);
  private destroyRef = inject(DestroyRef);

  readonly submitting = signal(false);
  readonly sent = signal(false);
  readonly serverError = signal('');

  readonly form = this.formBuilder.nonNullable.group({
    email: ['', [
      Validators.required,
      Validators.pattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)
    ]]
  });

  showError(): boolean {
    return shouldShowError(this.form.controls.email);
  }

  errorFor(): string {
    return firstMessage(this.form.controls.email, {
      required: 'Email adresa je obavezna.',
      pattern: 'Unesite ispravnu email adresu.'
    });
  }

  submit(): void {
    if (this.submitting() || this.sent()) {
      return;
    }

    this.serverError.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);

    this.auth.forgotPassword(this.form.controls.email.value)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.form.reset();
          this.sent.set(true);
        },
        error: error => {
          this.submitting.set(false);
          this.serverError.set(errorMessage(
            error, 'Zahtev trenutno nije moguće poslati. Pokušajte ponovo.'
          ));
        }
      });
  }
}
