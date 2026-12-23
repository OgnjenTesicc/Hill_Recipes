import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute } from '@angular/router';
import { Observable } from 'rxjs';

import { AdminReportService } from '../../../core/services/admin-report';
import { RecipeDetailsResponse } from '../../../shared/models/recipe';
import {
  AdminReport,
  REPORT_CONTENT_LABELS,
  REPORT_STATUS_LABELS,
} from '../../../shared/models/report';

export const REJECTION_REASON_MAX_LENGTH = 500;

// One report with the reported content. A reported recipe is loaded from the
// administrator endpoint, so it is shown also after it has been removed.
// A new report can be accepted or rejected here.
@Component({
  // eslint-disable-next-line @angular-eslint/prefer-standalone
  standalone: false,
  selector: 'app-report-details',
  templateUrl: './report-details.html',
  styleUrl: './report-details.css',
})
export class ReportDetails {
  private reportService = inject(AdminReportService);
  private snackBar = inject(MatSnackBar);
  private destroyRef = inject(DestroyRef);

  readonly report = signal<AdminReport | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');

  readonly recipe = signal<RecipeDetailsResponse | null>(null);
  readonly recipeError = signal('');
  readonly imageUrl = signal<string | null>(null);

  readonly removeContent = new FormControl(true, { nonNullable: true });
  readonly rejectionReason = new FormControl('', {
    nonNullable: true,
    // At least one character that is not a space.
    validators: [
      Validators.required,
      Validators.pattern(/\S/),
      Validators.maxLength(REJECTION_REASON_MAX_LENGTH),
    ],
  });
  readonly reasonMaxLength = REJECTION_REASON_MAX_LENGTH;
  readonly saving = signal(false);
  readonly decisionError = signal('');

  readonly contentLabels = REPORT_CONTENT_LABELS;
  readonly statusLabels = REPORT_STATUS_LABELS;

  constructor() {
    this.destroyRef.onDestroy(() => {
      const url = this.imageUrl();
      if (url) {
        URL.revokeObjectURL(url);
      }
    });

    const id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
    if (!Number.isSafeInteger(id) || id <= 0) {
      this.error.set('Prijava nije pronađena.');
      this.loading.set(false);
      return;
    }

    this.reportService
      .getReport(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: report => {
          this.report.set(report);
          this.loading.set(false);
          if (report.contentType === 'RECIPE') {
            this.loadRecipe(report.contentId);
          }
        },
        error: (err: HttpErrorResponse) => {
          this.error.set(
            err.status === 404
              ? 'Prijava nije pronađena.'
              : 'Prijavu trenutno nije moguće učitati. Pokušajte ponovo.',
          );
          this.loading.set(false);
        },
      });
  }

  // Only an existing recipe that has not been removed yet can be removed.
  canRemoveContent(report: AdminReport): boolean {
    return report.contentType === 'RECIPE' && report.contentName !== null && !report.contentRemoved;
  }

  accept(report: AdminReport): void {
    const remove = this.canRemoveContent(report) && this.removeContent.value;
    this.decide(
      () => this.reportService.acceptReport(report.id, remove),
      remove ? 'Prijava je prihvaćena i recept je uklonjen.' : 'Prijava je prihvaćena.',
    );
  }

  reject(report: AdminReport): void {
    this.rejectionReason.markAsTouched();
    if (this.rejectionReason.invalid) {
      return;
    }
    this.decide(
      () => this.reportService.rejectReport(report.id, this.rejectionReason.value.trim()),
      'Prijava je odbijena.',
    );
  }

  private decide(send: () => Observable<AdminReport>, message: string): void {
    if (this.saving()) {
      return;
    }

    this.saving.set(true);
    this.decisionError.set('');
    send()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: updated => {
          this.report.set(updated);
          this.saving.set(false);
          this.snackBar.open(message, 'U redu', { duration: 5000 });
        },
        error: (err: HttpErrorResponse) => {
          this.saving.set(false);
          this.decisionError.set(
            err.status === 409 && typeof err.error === 'string'
              ? err.error
              : 'Odluku nije moguće sačuvati. Pokušajte ponovo.',
          );
        },
      });
  }

  private loadRecipe(id: number): void {
    this.reportService
      .getReportedRecipe(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: recipe => {
          this.recipe.set(recipe);
          this.loadImage(id);
        },
        error: (err: HttpErrorResponse) =>
          this.recipeError.set(
            err.status === 404
              ? 'Prijavljeni recept ne postoji.'
              : 'Prijavljeni recept trenutno nije moguće učitati.',
          ),
      });
  }

  // The recipe is shown without the image when the image cannot be loaded.
  private loadImage(id: number): void {
    this.reportService
      .getReportedRecipeImage(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: image => this.imageUrl.set(URL.createObjectURL(image)),
        error: () => this.imageUrl.set(null),
      });
  }
}
