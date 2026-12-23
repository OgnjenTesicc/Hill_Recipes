import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { API_URL } from '../api';
import { AdminCategoryProposal } from '../../shared/models/category-proposal';

// Proposals of all users. The server allows these calls only to administrators.
@Service()
export class AdminCategoryProposalService {
  private http = inject(HttpClient);

  getPending(): Observable<AdminCategoryProposal[]> {
    return this.http.get<AdminCategoryProposal[]>(`${API_URL}/admin/category-proposals/pending`);
  }

  getProcessed(): Observable<AdminCategoryProposal[]> {
    return this.http.get<AdminCategoryProposal[]>(`${API_URL}/admin/category-proposals/processed`);
  }

  // The server adds the proposed category to the list of categories.
  accept(id: number): Observable<AdminCategoryProposal> {
    return this.http.put<AdminCategoryProposal>(`${API_URL}/admin/category-proposals/${id}/accept`, {});
  }

  reject(id: number, reason: string): Observable<AdminCategoryProposal> {
    return this.http.put<AdminCategoryProposal>(`${API_URL}/admin/category-proposals/${id}/reject`, { reason });
  }

  // Instead of a new category, the user is offered an existing one.
  suggest(id: number, categoryId: number, note?: string): Observable<AdminCategoryProposal> {
    return this.http.put<AdminCategoryProposal>(`${API_URL}/admin/category-proposals/${id}/suggest`, {
      categoryId,
      note,
    });
  }
}
