import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { AdminCategoryProposalService } from './admin-category-proposal';
import { API_URL } from '../api';

describe('AdminCategoryProposalService', () => {
  let service: AdminCategoryProposalService;
  let httpMock: HttpTestingController;
  const base = `${API_URL}/admin/category-proposals`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AdminCategoryProposalService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('loads pending and processed proposals', () => {
    service.getPending().subscribe();
    expect(httpMock.expectOne(`${base}/pending`).request.method).toBe('GET');

    service.getProcessed().subscribe();
    expect(httpMock.expectOne(`${base}/processed`).request.method).toBe('GET');
  });

  it('accepts a proposal', () => {
    service.accept(4).subscribe();

    const req = httpMock.expectOne(`${base}/4/accept`);
    expect(req.request.method).toBe('PUT');
  });

  it('rejects a proposal with a reason', () => {
    service.reject(4, 'Već postoji').subscribe();

    const req = httpMock.expectOne(`${base}/4/reject`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ reason: 'Već postoji' });
  });

  it('suggests an existing category', () => {
    service.suggest(4, 7, 'Ide u postojeću').subscribe();

    const req = httpMock.expectOne(`${base}/4/suggest`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ categoryId: 7, note: 'Ide u postojeću' });
  });
});
