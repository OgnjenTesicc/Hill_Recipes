import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import { ReportService } from '../../core/services/report';
import {
  REPORT_CONTENT_NAMES,
  REPORT_REASONS,
  ReportContentType,
} from '../models/report';

export interface ReportDialogData {
  contentType: ReportContentType;
  contentId: number;
  // Short description of the reported content shown in the dialog (optional).
  contentLabel?: string;
}

export const DESCRIPTION_MAX_LENGTH = 1000;

// Dialog with the form for the reason of a report. Closes with true when the
// report was sent and with false when the user cancelled.
@Component({
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  selector: 'app-report-dialog',
  styleUrl: './report-dialog.css',
  templateUrl: './report-dialog.html',
})
export class ReportDialog {
  protected readonly data = inject<ReportDialogData>(MAT_DIALOG_DATA);
  private dialogRef = inject(MatDialogRef<ReportDialog, boolean>);
  private reports = inject(ReportService);

  protected readonly reasons = REPORT_REASONS;
  protected readonly contentName = REPORT_CONTENT_NAMES[this.data.contentType];
  protected readonly descriptionMaxLength = DESCRIPTION_MAX_LENGTH;

  readonly form = new FormGroup({
    reason: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    description: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(DESCRIPTION_MAX_LENGTH)],
    }),
  });

  protected readonly sending = signal(false);
  protected readonly error = signal('');

  submit(): void {
    if (this.sending()) {
      return;
    }
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }

    const { reason, description } = this.form.getRawValue();
    this.sending.set(true);
    this.error.set('');

    this.reports
      .createReport({
        contentType: this.data.contentType,
        contentId: this.data.contentId,
        reason,
        description: description.trim() || undefined,
      })
      .subscribe({
        next: () => this.dialogRef.close(true),
        error: (err: unknown) => {
          this.sending.set(false);
          this.error.set(this.errorText(err));
        },
      });
  }

  cancel(): void {
    this.dialogRef.close(false);
  }

  private errorText(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
      if (err.status === 0) {
        return 'Server trenutno nije dostupan. Pokušajte ponovo kasnije.';
      }
      if (typeof err.error === 'string' && err.error.trim() && err.status < 500) {
        return err.error;
      }
      const reason = err.error?.reason;
      if (typeof reason === 'string' && reason.length > 0) {
        return reason;
      }
    }
    return 'Slanje prijave nije uspelo. Pokušajte ponovo.';
  }
}
