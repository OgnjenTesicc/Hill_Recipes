import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { API_URL } from '../api';
import { Profile } from '../../shared/models/profile';

@Service()
export class ProfileService {

  private http = inject(HttpClient);

  getMyProfile(): Observable<Profile> {
    return this.http.get<Profile>(`${API_URL}/profile`);
  }

  getProfile(username: string): Observable<Profile> {
    return this.http.get<Profile>(
      `${API_URL}/profile/${encodeURIComponent(username)}`
    );
  }
}