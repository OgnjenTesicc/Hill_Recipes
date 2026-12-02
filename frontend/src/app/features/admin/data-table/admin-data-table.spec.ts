import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AdminModule } from '../admin-module';
import { of, throwError } from 'rxjs';

import { AdminDataTable } from './admin-data-table';
import { TableQuery } from '../admin-models';

describe('AdminDataTable', () => {
  let fixture: ComponentFixture<AdminDataTable>;
  let component: AdminDataTable;
  let queries: TableQuery[];

  const setup = (loader: (q: TableQuery) => unknown) => {
    fixture = TestBed.createComponent(AdminDataTable);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('columns', [{ key: 'name', label: 'Naziv', sortKey: 'name', value: (r: { name?: string }) => r.name ?? '' }]);
    fixture.componentRef.setInput('loader', loader);
    fixture.detectChanges();
    component.start();
    fixture.detectChanges();
  };

  beforeEach(async () => {
    queries = [];
    await TestBed.configureTestingModule({
      imports: [AdminModule],
    }).compileComponents();
  });

  it('loads the first page with the default sort', () => {
    setup(q => {
      queries.push(q);
      return of({ content: [{ id: 1, name: 'Gluten' }], page: 0, size: 10, totalElements: 1, totalPages: 1 });
    });

    expect(queries[0]).toEqual({ page: 0, size: 10, sort: 'name', dir: 'asc', q: '' });
    expect(component.rows().length).toBe(1);
    expect(component.total()).toBe(1);
  });

  it('asks the server for the new page and sort', () => {
    setup(q => {
      queries.push(q);
      return of({ content: [], page: 0, size: 10, totalElements: 0, totalPages: 0 });
    });

    component.onPage({ pageIndex: 2, pageSize: 25, length: 100 });
    expect(queries.at(-1)).toMatchObject({ page: 2, size: 25 });

    component.onSort({ active: 'name', direction: 'desc' });
    expect(queries.at(-1)).toMatchObject({ page: 0, sort: 'name', dir: 'desc' });
  });

  it('shows an error when loading fails', () => {
    setup(() => throwError(() => new Error('fail')));

    expect(component.error()).toContain('ne mogu da se učitaju');
    expect(component.rows().length).toBe(0);
  });

  it('goes back one page when the last item of the last page is gone', () => {
    let calls = 0;
    setup(q => {
      queries.push(q);
      calls++;
      return calls === 2
        ? of({ content: [], page: 1, size: 10, totalElements: 10, totalPages: 1 })
        : of({ content: [{ id: 1, name: 'A' }], page: 0, size: 10, totalElements: 10, totalPages: 1 });
    });

    component.pageIndex.set(1);
    component.reload();
    expect(component.pageIndex()).toBe(0);
    expect(component.rows().length).toBe(1);
  });
});
