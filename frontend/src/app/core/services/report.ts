import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { API_URL } from '../api';
import { CreateReportRequest, Report } from '../../shared/models/report';

@Service()
export class ReportService {
  private http = inject(HttpClient);

  createReport(request: CreateReportRequest): Observable<Report> {
    return this.http.post<Report>(`${API_URL}/reports`, request);
  }

  // Only the reports of the logged in user, the newest first.
  getMyReports(): Observable<Report[]> {
    return this.http.get<Report[]>(`${API_URL}/reports/my`);
  }

  // Possible only while the report is new.
  withdrawReport(id: number): Observable<Report> {
    return this.http.put<Report>(`${API_URL}/reports/${id}/withdraw`, {});
  }
}
