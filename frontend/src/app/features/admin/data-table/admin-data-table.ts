import { Component, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Sort } from '@angular/material/sort';
import { PageEvent } from '@angular/material/paginator';
import { catchError, debounceTime, distinctUntilChanged, Observable, of, Subject, switchMap, tap } from 'rxjs';

import { ColumnDef } from '../admin-config';
import { PageResponse, TableQuery } from '../admin-models';

interface Row {
  id: number;
}

/**
 * Shared table of the administrator part: sorting, pagination and search are
 * done by the server, so the table works with any amount of data.
 */
@Component({
  // eslint-disable-next-line @angular-eslint/prefer-standalone
  standalone: false,
  selector: 'app-admin-data-table',
  templateUrl: './admin-data-table.html',
  styleUrl: './admin-data-table.css',
})
export class AdminDataTable {

  readonly columns = input.required<ColumnDef<Row>[]>();
  readonly loader = input.required<(query: TableQuery) => Observable<PageResponse<Row>>>();
  readonly defaultSort = input('name');
  readonly searchLabel = input('Pretraga');

  readonly edit = output<Row>();
  readonly remove = output<Row>();

  readonly rows = signal<Row[]>([]);
  readonly total = signal(0);
  readonly loading = signal(false);
  readonly error = signal('');

  readonly pageIndex = signal(0);
  readonly pageSize = signal(10);
  readonly sortActive = signal<string | null>(null);
  readonly sortDirection = signal<'asc' | 'desc'>('asc');
  readonly search = signal('');

  private readonly load$ = new Subject<void>();
  private readonly searchInput$ = new Subject<string>();

  constructor() {
    this.load$.pipe(
      tap(() => {
        this.loading.set(true);
        this.error.set('');
      }),
      switchMap(() =>
        this.loader()(this.query()).pipe(
          catchError(() => {
            this.rows.set([]);
            this.total.set(0);
            this.loading.set(false);
            this.error.set('Podaci trenutno ne mogu da se učitaju.');
            return of(null);
          })
        )
      ),
      takeUntilDestroyed()
    ).subscribe(page => {
      if (!page) {
        return;
      }

      // The last item of the last page was deleted: go one page back.
      if (page.content.length === 0 && page.totalElements > 0 && this.pageIndex() > 0) {
        this.pageIndex.set(Math.max(page.totalPages - 1, 0));
        this.load$.next();
        return;
      }

      this.rows.set(page.content);
      this.total.set(page.totalElements);
      this.loading.set(false);
    });

    this.searchInput$.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      takeUntilDestroyed()
    ).subscribe(value => {
      this.search.set(value.trim());
      this.pageIndex.set(0);
      this.load$.next();
    });
  }

  displayedColumns(): string[] {
    return [...this.columns().map(column => column.key), 'actions'];
  }

  /** Loads the data again, for example after adding or deleting an item. */
  reload(firstPage = false): void {
    if (firstPage) {
      this.pageIndex.set(0);
    }
    this.load$.next();
  }

  /** Clears the search and goes to the first page, used when the group changes. */
  reset(): void {
    this.search.set('');
    this.pageIndex.set(0);
    this.load$.next();
  }

  onSearch(event: Event): void {
    this.searchInput$.next((event.target as HTMLInputElement).value);
  }

  onSort(sort: Sort): void {
    this.sortActive.set(sort.direction ? sort.active : null);
    this.sortDirection.set(sort.direction === 'desc' ? 'desc' : 'asc');
    this.pageIndex.set(0);
    this.load$.next();
  }

  onPage(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.load$.next();
  }

  private query(): TableQuery {
    return {
      page: this.pageIndex(),
      size: this.pageSize(),
      sort: this.sortActive() ?? this.defaultSort(),
      dir: this.sortActive() ? this.sortDirection() : 'asc',
      q: this.search(),
    };
  }

  /** Called by the page once the table exists, so the first page is loaded. */
  start(): void {
    this.load$.next();
  }
}
