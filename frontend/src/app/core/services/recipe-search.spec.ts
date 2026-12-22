import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { RecipeSearchFilters, RecipeSearchService } from './recipe-search';
import { API_URL } from '../api';

describe('RecipeSearchService', () => {
  let service: RecipeSearchService;
  let httpMock: HttpTestingController;

  const noFilters: RecipeSearchFilters = {
    name: '',
    minTime: null,
    maxTime: null,
    mealTypes: [],
    dishTypes: [],
    dietTypes: [],
    withoutAllergens: [],
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(RecipeSearchService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('searches recipes by name with the page and the size', () => {
    service.search({ ...noFilters, name: 'pita', minTime: 10, maxTime: 120 }, 2, 6).subscribe(page => {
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
    service.search(noFilters).subscribe();

    const req = httpMock.expectOne(r => r.url === `${API_URL}/recipes/search`);
    expect(req.request.params.get('name')).toBe('');
    expect(req.request.params.has('minTime')).toBe(false);
    expect(req.request.params.has('maxTime')).toBe(false);
    expect(req.request.params.has('mealTypes')).toBe(false);
    expect(req.request.params.has('dishTypes')).toBe(false);
    expect(req.request.params.has('dietTypes')).toBe(false);
    expect(req.request.params.has('withoutAllergens')).toBe(false);
    expect(req.request.params.get('page')).toBe('0');
    expect(req.request.params.get('size')).toBe('12');
    req.flush({ content: [], page: 0, size: 12, totalElements: 0, totalPages: 0, last: true });
  });

  it('sends the chosen types and allergens', () => {
    service
      .search({ ...noFilters, mealTypes: [1], dishTypes: [2, 3], dietTypes: [4], withoutAllergens: [5, 6] })
      .subscribe();

    const req = httpMock.expectOne(r => r.url === `${API_URL}/recipes/search`);
    expect(req.request.params.get('mealTypes')).toBe('1');
    expect(req.request.params.get('dishTypes')).toBe('2,3');
    expect(req.request.params.get('dietTypes')).toBe('4');
    expect(req.request.params.get('withoutAllergens')).toBe('5,6');
    req.flush({ content: [], page: 0, size: 12, totalElements: 0, totalPages: 0, last: true });
  });

  it('sends the chosen ingredients and the limit to the analysis', () => {
    service.analyze([3, 8], 2, 1, 6).subscribe();

    const req = httpMock.expectOne(r => r.url === `${API_URL}/recipes/analysis`);
    expect(req.request.params.get('ingredients')).toBe('3,8');
    expect(req.request.params.get('maxMissing')).toBe('2');
    expect(req.request.params.get('page')).toBe('1');
    expect(req.request.params.get('size')).toBe('6');
    req.flush({ content: [], page: 1, size: 6, totalElements: 0, totalPages: 0 });
  });

  it('loads the allergens from the server', () => {
    let names: string[] = [];
    service.getAllergens().subscribe(allergens => (names = allergens.map(a => a.name)));

    httpMock.expectOne(`${API_URL}/lists/allergens`).flush([{ id: 1, name: 'gluten' }]);
    expect(names).toEqual(['gluten']);
  });
});
