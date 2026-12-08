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

  it('loads the reports of the logged in user', () => {
    service.getMyReports().subscribe(reports => {
      expect(reports.length).toBe(1);
      expect(reports[0].status).toBe('NEW');
    });

    const req = httpMock.expectOne(`${API_URL}/reports/my`);
    expect(req.request.method).toBe('GET');
    req.flush([
      {
        id: 7,
        contentType: 'RECIPE',
        contentId: 3,
        reason: 'Spam',
        description: null,
        status: 'NEW',
        createdAt: '2026-12-08T20:00:00',
      },
    ]);
  });

  it('withdraws a report', () => {
    service.withdrawReport(7).subscribe(report => {
      expect(report.status).toBe('WITHDRAWN');
    });

    const req = httpMock.expectOne(`${API_URL}/reports/7/withdraw`);
    expect(req.request.method).toBe('PUT');
    req.flush({
      id: 7,
      contentType: 'RECIPE',
      contentId: 3,
      reason: 'Spam',
      description: null,
      status: 'WITHDRAWN',
      createdAt: '2026-12-08T20:00:00',
    });
  });
});
