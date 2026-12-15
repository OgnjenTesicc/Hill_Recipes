import { inject, Service } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { API_URL } from '../api';
import { RecipePageResponse } from '../../shared/models/recipe';

// Time limits are in minutes; null means that the limit is not set.
export interface RecipeSearchFilters {
  name: string;
  minTime: number | null;
  maxTime: number | null;
}

@Service()
export class RecipeSearchService {
  private http = inject(HttpClient);

  // Recipes whose name contains the given text (any letter case) and whose
  // preparation time is between the limits. One page.
  search(filters: RecipeSearchFilters, page = 0, size = 12): Observable<RecipePageResponse> {
    let params = new HttpParams().set('name', filters.name).set('page', page).set('size', size);
    if (filters.minTime !== null) {
      params = params.set('minTime', filters.minTime);
    }
    if (filters.maxTime !== null) {
      params = params.set('maxTime', filters.maxTime);
    }

    return this.http.get<RecipePageResponse>(`${API_URL}/recipes/search`, { params });
  }
}
