import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { API_URL } from '../api';
import {
  CategoryProposal,
  CreateCategoryProposalRequest,
} from '../../shared/models/category-proposal';

@Service()
export class CategoryProposalService {
  private http = inject(HttpClient);

  createProposal(request: CreateCategoryProposalRequest): Observable<CategoryProposal> {
    return this.http.post<CategoryProposal>(`${API_URL}/category-proposals`, request);
  }

  // Only the proposals of the logged in user, the newest first.
  getMyProposals(): Observable<CategoryProposal[]> {
    return this.http.get<CategoryProposal[]>(`${API_URL}/category-proposals/my`);
  }
}
