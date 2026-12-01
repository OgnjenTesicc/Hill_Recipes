import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { HomeService } from './home';
import { API_URL } from '../api';

describe('HomeService', () => {
  let service: HomeService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(HomeService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('loads the latest recipes', () => {
    service.getLatest().subscribe(recipes => expect(recipes).toEqual([]));
    const req = httpMock.expectOne(`${API_URL}/home/latest`);
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('loads the popular recipes', () => {
    service.getPopular().subscribe(recipes => expect(recipes).toEqual([]));
    httpMock.expectOne(`${API_URL}/home/popular`).flush([]);
  });

  it('loads the recipes the user can prepare', () => {
    service.getPreparable().subscribe(result => {
      expect(result.pantryEmpty).toBe(true);
      expect(result.recipes).toEqual([]);
    });
    httpMock
      .expectOne(`${API_URL}/home/preparable`)
      .flush({ pantryEmpty: true, recipes: [] });
  });
});
