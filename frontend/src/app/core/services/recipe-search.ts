import { inject, Service } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { API_URL } from '../api';
import { Allergen } from '../../shared/models/allergen';
import { RecipeAnalysisPage, RecipePageResponse } from '../../shared/models/recipe';

// All filters are optional. Time limits are in minutes; null means that the
// limit is not set. The lists hold ids and an empty one means no filter.
export interface RecipeSearchFilters {
  name: string;
  minTime: number | null;
  maxTime: number | null;
  mealTypes: number[];
  dishTypes: number[];
  dietTypes: number[];
  withoutAllergens: number[];
}

@Service()
export class RecipeSearchService {
  private http = inject(HttpClient);

  // One page of the recipes that satisfy all the given filters.
  search(filters: RecipeSearchFilters, page = 0, size = 12): Observable<RecipePageResponse> {
    let params = new HttpParams().set('name', filters.name).set('page', page).set('size', size);
    if (filters.minTime !== null) {
      params = params.set('minTime', filters.minTime);
    }
    if (filters.maxTime !== null) {
      params = params.set('maxTime', filters.maxTime);
    }
    for (const key of ['mealTypes', 'dishTypes', 'dietTypes', 'withoutAllergens'] as const) {
      if (filters[key].length > 0) {
        params = params.set(key, filters[key].join(','));
      }
    }

    return this.http.get<RecipePageResponse>(`${API_URL}/recipes/search`, { params });
  }

  // Recipes that lack at most maxMissing of the given ingredients. The ones
  // that can be made at once come first. One page.
  analyze(ingredientIds: number[], maxMissing: number, page = 0, size = 12): Observable<RecipeAnalysisPage> {
    const params = new HttpParams()
      .set('ingredients', ingredientIds.join(','))
      .set('maxMissing', maxMissing)
      .set('page', page)
      .set('size', size);

    return this.http.get<RecipeAnalysisPage>(`${API_URL}/recipes/analysis`, { params });
  }

  getAllergens(): Observable<Allergen[]> {
    return this.http.get<Allergen[]>(`${API_URL}/lists/allergens`);
  }
}
