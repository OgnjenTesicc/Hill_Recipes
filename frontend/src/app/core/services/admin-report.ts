import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { API_URL } from '../api';
import { RecipeDetailsResponse } from '../../shared/models/recipe';
import { AdminReport } from '../../shared/models/report';

// Reports of all users. The server allows these calls only to administrators.
@Service()
export class AdminReportService {
  private http = inject(HttpClient);

  getActiveReports(): Observable<AdminReport[]> {
    return this.http.get<AdminReport[]>(`${API_URL}/admin/reports/active`);
  }

  getProcessedReports(): Observable<AdminReport[]> {
    return this.http.get<AdminReport[]>(`${API_URL}/admin/reports/processed`);
  }

  getReport(id: number): Observable<AdminReport> {
    return this.http.get<AdminReport>(`${API_URL}/admin/reports/${id}`);
  }

  // removeContent: the reported recipe is removed as well.
  acceptReport(id: number, removeContent: boolean): Observable<AdminReport> {
    return this.http.put<AdminReport>(`${API_URL}/admin/reports/${id}/accept`, { removeContent });
  }

  rejectReport(id: number, reason: string): Observable<AdminReport> {
    return this.http.put<AdminReport>(`${API_URL}/admin/reports/${id}/reject`, { reason });
  }

  // The reported recipe, also when it has been removed.
  getReportedRecipe(id: number): Observable<RecipeDetailsResponse> {
    return this.http.get<RecipeDetailsResponse>(`${API_URL}/admin/recipes/${id}`);
  }

  getReportedRecipeImage(id: number): Observable<Blob> {
    return this.http.get(`${API_URL}/admin/recipes/${id}/image`, { responseType: 'blob' });
  }
}
