import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { catchError, map, of, switchMap } from 'rxjs';

import { AdminReportService } from '../../../core/services/admin-report';
import {
  AdminReport,
  REPORT_CONTENT_LABELS,
  REPORT_STATUS_LABELS,
} from '../../../shared/models/report';

// Reports of all users for the administrator. Active and processed reports are
// separate; the chosen list is kept in the address (?list=processed).
@Component({
  // eslint-disable-next-line @angular-eslint/prefer-standalone
  standalone: false,
  selector: 'app-report-list',
  templateUrl: './report-list.html',
  styleUrl: './report-list.css',
})
export class ReportList {
  private reportService = inject(AdminReportService);
  private route = inject(ActivatedRoute);

  readonly processed = signal(false);
  readonly reports = signal<AdminReport[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  readonly contentLabels = REPORT_CONTENT_LABELS;
  readonly statusLabels = REPORT_STATUS_LABELS;

  constructor() {
    this.route.queryParamMap
      .pipe(
        switchMap(params => {
          const processed = params.get('list') === 'processed';
          this.processed.set(processed);
          this.loading.set(true);
          this.error.set('');

          const request = processed
            ? this.reportService.getProcessedReports()
            : this.reportService.getActiveReports();
          return request.pipe(
            map(reports => ({ reports, failed: false })),
            catchError(() => of({ reports: [] as AdminReport[], failed: true })),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe(({ reports, failed }) => {
        this.reports.set(reports);
        this.error.set(failed ? 'Prijave trenutno nije moguće učitati. Pokušajte ponovo.' : '');
        this.loading.set(false);
      });
  }

  contentName(report: AdminReport): string {
    return report.contentName ?? `${this.contentLabels[report.contentType]} #${report.contentId}`;
  }
}
