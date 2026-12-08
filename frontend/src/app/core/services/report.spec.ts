import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { ReportService } from './report';
import { API_URL } from '../api';

describe('ReportService', () => {
  let service: ReportService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ReportService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('sends a new report to the server', () => {
    const request = {
      contentType: 'COMMENT' as const,
      contentId: 42,
      reason: 'Spam',
      description: 'Ponavlja se',
    };

    service.createReport(request).subscribe(report => {
      expect(report.id).toBe(7);
      expect(report.status).toBe('NEW');
    });

    const req = httpMock.expectOne(`${API_URL}/reports`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(request);
    req.flush({
      id: 7,
      contentType: 'COMMENT',
      contentId: 42,
      reason: 'Spam',
      description: 'Ponavlja se',
      status: 'NEW',
      createdAt: '2026-12-08T20:00:00',
    });
  });
});
