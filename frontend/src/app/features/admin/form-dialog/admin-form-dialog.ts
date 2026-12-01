import { Component, inject, signal } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Observable } from 'rxjs';

import { AdminApiService } from '../admin-api';
import { FieldDef, FieldOption } from '../admin-config';

export interface AdminFormData {
  title: string;
  fields: FieldDef[];
  values: Record<string, unknown>;
  /** Sends the values to the server; the dialog closes when it succeeds. */
  save: (values: Record<string, unknown>) => Observable<unknown>;
}

/** One dialog for adding and editing, built from the field definitions of the page. */
@Component({
  // eslint-disable-next-line @angular-eslint/prefer-standalone
  standalone: false,
  selector: 'app-admin-form-dialog',
  templateUrl: './admin-form-dialog.html',
  styleUrl: './admin-form-dialog.css',
})
export class AdminFormDialog {
  readonly data = inject<AdminFormData>(MAT_DIALOG_DATA);
  private dialogRef = inject(MatDialogRef<AdminFormDialog, boolean>);
  private api = inject(AdminApiService);
  private fb = inject(FormBuilder);

  readonly options = signal<Record<string, FieldOption[]>>({});
  readonly saving = signal(false);
  readonly error = signal('');

  readonly form: FormGroup = this.fb.group({});

  constructor() {
    for (const field of this.data.fields) {
      const validators = [];
      if (field.required) {
        validators.push(Validators.required);
      }
      if (field.maxLength) {
        validators.push(Validators.maxLength(field.maxLength));
      }
      this.form.addControl(
        field.key,
        new FormControl(this.data.values[field.key] ?? null, validators)
      );

      if (field.options) {
        this.options.update(current => ({ ...current, [field.key]: field.options ?? [] }));
      }
      if (field.loadOptions) {
        field.loadOptions(this.api).subscribe({
          next: loaded => this.options.update(current => ({ ...current, [field.key]: loaded })),
          error: () => this.error.set('Liste za izbor ne mogu da se učitaju.'),
        });
      }
    }
  }

  visible(field: FieldDef): boolean {
    return !field.visibleWhen || field.visibleWhen(this.form.getRawValue());
  }

  submit(): void {
    if (this.saving()) {
      return;
    }

    // Hidden fields must not block saving.
    for (const field of this.data.fields) {
      const control = this.form.get(field.key);
      if (!control) {
        continue;
      }
      if (this.visible(field)) {
        control.enable({ emitEvent: false });
      } else {
        control.disable({ emitEvent: false });
      }
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.error.set('');
    this.data.save({ ...this.data.values, ...this.form.getRawValue() }).subscribe({
      next: () => this.dialogRef.close(true),
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        this.error.set(this.messageFor(err));
      },
    });
  }

  cancel(): void {
    this.dialogRef.close(false);
  }

  private messageFor(err: HttpErrorResponse): string {
    // The server sends its message as plain text.
    if (typeof err.error === 'string' && err.error.trim() && err.status >= 400 && err.status < 500) {
      return err.error;
    }
    return 'Čuvanje nije uspelo. Pokušajte ponovo.';
  }
}
