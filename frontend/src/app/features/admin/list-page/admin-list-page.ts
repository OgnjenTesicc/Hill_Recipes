import { AfterViewInit, Component, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable } from 'rxjs';

import { AdminApiService } from '../admin-api';
import { ADMIN_RESOURCES, AdminResource } from '../admin-config';
import { PageResponse, TableQuery } from '../admin-models';
import { AdminDataTable } from '../data-table/admin-data-table';
import { AdminFormDialog } from '../form-dialog/admin-form-dialog';
import { ConfirmDeleteDialog } from '../confirm-delete-dialog/confirm-delete-dialog';

interface Row {
  id: number;
}

/** One page for every admin list; the "resource" value of the route says which one. */
@Component({
  // eslint-disable-next-line @angular-eslint/prefer-standalone
  standalone: false,
  selector: 'app-admin-list-page',
  templateUrl: './admin-list-page.html',
  styleUrl: './admin-list-page.css',
})
export class AdminListPage implements AfterViewInit {
  private api = inject(AdminApiService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);

  readonly resource: AdminResource<Row> = ADMIN_RESOURCES[inject(ActivatedRoute).snapshot.data['resource']];
  readonly group = signal<string | null>(this.resource.groups?.[0]?.value ?? null);

  private readonly table = viewChild(AdminDataTable);

  readonly loader = (query: TableQuery): Observable<PageResponse<Row>> =>
    this.api.page<Row>(this.resource.path, query, this.extraParams());

  ngAfterViewInit(): void {
    // Wait one tick, the table is created inside the page template.
    queueMicrotask(() => this.table()?.start());
  }

  selectGroup(value: string): void {
    if (value === this.group()) {
      return;
    }
    this.group.set(value);
    this.table()?.reset();
  }

  add(): void {
    this.openForm(this.resource.addTitle, this.resource.emptyForm, values =>
      this.api.create(this.resource.path, this.resource.toRequest(values, this.group()))
    , 'Stavka je dodata.', true);
  }

  edit(row: Row): void {
    this.openForm(this.resource.editTitle, this.resource.toForm(row), values =>
      this.api.update(this.resource.path, row.id, this.resource.toRequest(values, this.group()))
    , 'Izmene su sačuvane.', false);
  }

  remove(row: Row): void {
    this.dialog
      .open(ConfirmDeleteDialog, { data: { message: this.resource.deleteMessage(row) } })
      .afterClosed()
      .subscribe(confirmed => {
        if (!confirmed) {
          return;
        }
        this.api.remove(this.resource.path, row.id).subscribe({
          next: () => {
            this.snackBar.open('Stavka je obrisana.', 'U redu', { duration: 4000 });
            this.table()?.reload();
          },
          error: (err: HttpErrorResponse) =>
            this.snackBar.open(this.deleteError(err), 'U redu', { duration: 8000 }),
        });
      });
  }

  private openForm(
    title: string,
    values: Record<string, unknown>,
    save: (values: Record<string, unknown>) => Observable<unknown>,
    successMessage: string,
    firstPage: boolean
  ): void {
    this.dialog
      .open(AdminFormDialog, {
        data: { title, fields: this.resource.fields, values, save },
        autoFocus: 'first-tabbable',
      })
      .afterClosed()
      .subscribe(saved => {
        if (saved) {
          this.snackBar.open(successMessage, 'U redu', { duration: 4000 });
          this.table()?.reload(firstPage);
        }
      });
  }

  private extraParams(): Record<string, string> {
    const param = this.resource.groupParam;
    const group = this.group();
    return param && group ? { [param]: group } : {};
  }

  private deleteError(err: HttpErrorResponse): string {
    if (typeof err.error === 'string' && err.error.trim() && err.status >= 400 && err.status < 500) {
      return err.error;
    }
    return 'Brisanje nije uspelo. Pokušajte ponovo.';
  }
}
