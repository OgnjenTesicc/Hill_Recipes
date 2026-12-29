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

  updateProfile(
    region: string,
    biography: string,
    image?: File
  ): Observable<Profile> {

    const formData = new FormData();

    formData.append('region', region);
    formData.append('biography', biography);

    if (image) {
      formData.append('image', image);
    }

    return this.http.put<Profile>(
      `${API_URL}/profile`,
      formData
    );
  }

  changePassword(oldPassword: string, newPassword: string): Observable<void> {
    return this.http.put<void>(
      `${API_URL}/profile/password`,
      { oldPassword, newPassword }
    );
  }

  getProfileImage(username: string): Observable<Blob> {
    return this.http.get(
      `${API_URL}/profile/${encodeURIComponent(username)}/image`,
      { responseType: 'blob' }
    );
  }
}
