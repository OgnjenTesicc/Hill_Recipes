import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { RecipeSearchService } from './recipe-search';
import { API_URL } from '../api';

describe('RecipeSearchService', () => {
  let service: RecipeSearchService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(RecipeSearchService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('searches recipes by name with the page and the size', () => {
    service.search({ name: 'pita', minTime: 10, maxTime: 120 }, 2, 6).subscribe(page => {
      expect(page.totalElements).toBe(0);
    });

    const req = httpMock.expectOne(r => r.url === `${API_URL}/recipes/search`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('name')).toBe('pita');
    expect(req.request.params.get('minTime')).toBe('10');
    expect(req.request.params.get('maxTime')).toBe('120');
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('size')).toBe('6');
    req.flush({ content: [], page: 2, size: 6, totalElements: 0, totalPages: 0, last: true });
  });

  it('uses the first page and 12 results by default and leaves out missing limits', () => {
    service.search({ name: '', minTime: null, maxTime: null }).subscribe();

    const req = httpMock.expectOne(r => r.url === `${API_URL}/recipes/search`);
    expect(req.request.params.get('name')).toBe('');
    expect(req.request.params.has('minTime')).toBe(false);
    expect(req.request.params.has('maxTime')).toBe(false);
    expect(req.request.params.get('page')).toBe('0');
    expect(req.request.params.get('size')).toBe('12');
    req.flush({ content: [], page: 0, size: 12, totalElements: 0, totalPages: 0, last: true });
  });
});
