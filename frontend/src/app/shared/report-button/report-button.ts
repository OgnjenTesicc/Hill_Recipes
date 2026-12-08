import { Component, inject, input } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';

import { ReportContentType } from '../models/report';
import { ReportDialog, ReportDialogData } from '../report-dialog/report-dialog';

// "Prijavi" button for a recipe, a comment or a photo. It opens the report
// form and shows a confirmation after the report is sent. The pages with
// recipes, comments and photos only need to place this component.
@Component({
  selector: 'app-report-button',
  styleUrl: './report-button.css',
  templateUrl: './report-button.html',
})
export class ReportButton {
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);

  readonly contentType = input.required<ReportContentType>();
  readonly contentId = input.required<number>();
  readonly contentLabel = input<string>();
  readonly label = input('Prijavi');

  open(): void {
    this.dialog
      .open<ReportDialog, ReportDialogData, boolean>(ReportDialog, {
        data: {
          contentType: this.contentType(),
          contentId: this.contentId(),
          contentLabel: this.contentLabel(),
        },
        maxWidth: '95vw',
        autoFocus: 'first-tabbable',
      })
      .afterClosed()
      .subscribe(sent => {
        if (sent) {
          this.snackBar.open('Prijava je poslata. Hvala vam.', 'U redu', { duration: 5000 });
        }
      });
  }
}
