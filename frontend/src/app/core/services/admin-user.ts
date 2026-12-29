import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { API_URL } from '../api';
import { AdminUser } from '../../shared/models/admin-user';

@Service()
export class AdminUserService {
  private http = inject(HttpClient);

  getUsers(): Observable<AdminUser[]> {
    return this.http.get<AdminUser[]>(`${API_URL}/admin/users`);
  }

  assignAdminRole(id: number): Observable<AdminUser> {
    return this.http.put<AdminUser>(`${API_URL}/admin/users/${id}/role`, null);
  }
}
