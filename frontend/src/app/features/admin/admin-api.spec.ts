import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { AdminApiService } from './admin-api';

describe('AdminApiService', () => {
  let api: AdminApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(AdminApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('sends paging, sorting and search to the server', () => {
    api.page('allergens', { page: 1, size: 5, sort: 'name', dir: 'desc', q: 'glu' }).subscribe();

    const req = http.expectOne(r => r.url.endsWith('/admin/allergens'));
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('page')).toBe('1');
    expect(req.request.params.get('size')).toBe('5');
    expect(req.request.params.get('sort')).toBe('name');
    expect(req.request.params.get('dir')).toBe('desc');
    expect(req.request.params.get('q')).toBe('glu');
    req.flush({ content: [], page: 1, size: 5, totalElements: 0, totalPages: 0 });
  });

  it('adds the group parameter for recipe types', () => {
    api.page('recipe-types', { page: 0, size: 10, sort: 'name', dir: 'asc', q: '' }, { kind: 'DIET' }).subscribe();

    const req = http.expectOne(r => r.url.endsWith('/admin/recipe-types'));
    expect(req.request.params.get('kind')).toBe('DIET');
    req.flush({ content: [], page: 0, size: 10, totalElements: 0, totalPages: 0 });
  });

  it('updates and deletes by id', () => {
    api.update('allergens', 3, { name: 'x' }).subscribe();
    http.expectOne(r => r.method === 'PUT' && r.url.endsWith('/admin/allergens/3')).flush({});

    api.remove('allergens', 3).subscribe();
    http.expectOne(r => r.method === 'DELETE' && r.url.endsWith('/admin/allergens/3')).flush(null);
  });

  it('loads the shared lists', () => {
    api.list('allergens').subscribe();
    http.expectOne(r => r.url.endsWith('/lists/allergens')).flush([]);
  });
});
