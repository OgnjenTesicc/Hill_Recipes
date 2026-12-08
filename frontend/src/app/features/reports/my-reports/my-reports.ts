import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';

import { ReportService } from '../../../core/services/report';
import {
  REPORT_CONTENT_LABELS,
  REPORT_STATUS_LABELS,
  Report,
} from '../../../shared/models/report';

// "Moje prijave" page: the reports of the logged in user with their status.
// A report can be withdrawn only while its status is new.
@Component({
  // eslint-disable-next-line @angular-eslint/prefer-standalone
  standalone: false,
  selector: 'app-my-reports',
  templateUrl: './my-reports.html',
  styleUrl: './my-reports.css',
})
export class MyReports implements OnInit {
  private reportService = inject(ReportService);
  private snackBar = inject(MatSnackBar);
  private destroyRef = inject(DestroyRef);

  readonly reports = signal<Report[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  // Id of the report that is being withdrawn right now (disables its button).
  readonly withdrawingId = signal<number | null>(null);

  readonly contentLabels = REPORT_CONTENT_LABELS;
  readonly statusLabels = REPORT_STATUS_LABELS;

  ngOnInit(): void {
    this.reportService
      .getMyReports()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: reports => {
          this.reports.set(reports);
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Prijave trenutno nije moguće učitati. Pokušajte ponovo.');
          this.loading.set(false);
        },
      });
  }

  // "Recept #12": the content has no title here because the report only
  // stores its type and its number.
  contentName(report: Report): string {
    return `${this.contentLabels[report.contentType]} #${report.contentId}`;
  }

  canWithdraw(report: Report): boolean {
    return report.status === 'NEW';
  }

  withdraw(report: Report): void {
    if (!this.canWithdraw(report) || this.withdrawingId() !== null) {
      return;
    }

    this.withdrawingId.set(report.id);
    this.reportService
      .withdrawReport(report.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: updated => {
          this.reports.update(list => list.map(item => (item.id === updated.id ? updated : item)));
          this.withdrawingId.set(null);
          this.snackBar.open('Prijava je povučena.', 'U redu', { duration: 5000 });
        },
        error: (err: HttpErrorResponse) => {
          this.withdrawingId.set(null);
          this.snackBar.open(this.errorText(err), 'U redu', { duration: 7000 });
        },
      });
  }

  private errorText(err: HttpErrorResponse): string {
    if (typeof err.error === 'string' && err.error.trim()) {
      return err.error;
    }
    return 'Prijavu nije moguće povući. Pokušajte ponovo.';
  }
}
