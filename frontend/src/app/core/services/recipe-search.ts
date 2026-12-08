import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { API_URL } from '../api';
import { RecipePageResponse } from '../../shared/models/recipe';

@Service()
export class RecipeSearchService {
  private http = inject(HttpClient);

  // Recipes whose name contains the given text (any letter case). One page.
  searchByName(name: string, page = 0, size = 12): Observable<RecipePageResponse> {
    return this.http.get<RecipePageResponse>(`${API_URL}/recipes/search`, {
      params: { name, page, size },
    });
  }
}
