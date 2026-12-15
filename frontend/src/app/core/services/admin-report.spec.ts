import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { AdminReportService } from './admin-report';
import { API_URL } from '../api';

describe('AdminReportService', () => {
  let service: AdminReportService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AdminReportService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('loads active reports, processed reports and one report', () => {
    service.getActiveReports().subscribe();
    service.getProcessedReports().subscribe();
    service.getReport(7).subscribe();

    for (const path of ['active', 'processed', '7']) {
      const req = httpMock.expectOne(`${API_URL}/admin/reports/${path}`);
      expect(req.request.method).toBe('GET');
      req.flush([]);
    }
  });

  it('loads the reported recipe and its image from the administrator endpoints', () => {
    service.getReportedRecipe(3).subscribe();
    service.getReportedRecipeImage(3).subscribe();

    httpMock.expectOne(`${API_URL}/admin/recipes/3`).flush({});
    const image = httpMock.expectOne(`${API_URL}/admin/recipes/3/image`);
    expect(image.request.responseType).toBe('blob');
    image.flush(new Blob(['x']));
  });
});
