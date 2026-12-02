import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { API_URL } from '../api';
import { PreparableRecipes, RecipeSummary } from '../../shared/models/recipe-summary';

@Service()
export class HomeService {
  private http = inject(HttpClient);

  getLatest(): Observable<RecipeSummary[]> {
    return this.http.get<RecipeSummary[]>(`${API_URL}/home/latest`);
  }

  getPopular(): Observable<RecipeSummary[]> {
    return this.http.get<RecipeSummary[]>(`${API_URL}/home/popular`);
  }

  getPreparable(): Observable<PreparableRecipes> {
    return this.http.get<PreparableRecipes>(`${API_URL}/home/preparable`);
  }
}
