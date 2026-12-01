import { inject, Service } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { API_URL } from '../../core/api';
import { PageResponse, TableQuery } from './admin-models';

/**
 * Calls the administrator endpoints (/api/admin/...) and the shared lists
 * (/api/lists/...). The path is the name of the resource, for example "allergens".
 */
@Service()
export class AdminApiService {
  private http = inject(HttpClient);

  page<T>(path: string, query: TableQuery, extra: Record<string, string> = {}): Observable<PageResponse<T>> {
    let params = new HttpParams()
      .set('page', query.page)
      .set('size', query.size)
      .set('sort', query.sort)
      .set('dir', query.dir)
      .set('q', query.q);

    for (const [key, value] of Object.entries(extra)) {
      params = params.set(key, value);
    }

    return this.http.get<PageResponse<T>>(`${API_URL}/admin/${path}`, { params });
  }

  create<T>(path: string, body: unknown): Observable<T> {
    return this.http.post<T>(`${API_URL}/admin/${path}`, body);
  }

  update<T>(path: string, id: number, body: unknown): Observable<T> {
    return this.http.put<T>(`${API_URL}/admin/${path}/${id}`, body);
  }

  remove(path: string, id: number): Observable<void> {
    return this.http.delete<void>(`${API_URL}/admin/${path}/${id}`);
  }

  list<T>(path: string, params: Record<string, string> = {}): Observable<T[]> {
    return this.http.get<T[]>(`${API_URL}/lists/${path}`, { params });
  }
}
