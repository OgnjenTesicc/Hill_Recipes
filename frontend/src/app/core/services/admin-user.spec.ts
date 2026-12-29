import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { AdminUserService } from './admin-user';
import { API_URL } from '../api';
import { AdminUser } from '../../shared/models/admin-user';

describe('AdminUserService', () => {
  let service: AdminUserService;
  let http: HttpTestingController;
  const user: AdminUser = {
    id: 11, username: 'petar', email: 'petar@test.local', role: 'USER', active: true
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(AdminUserService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads the users from the administrator endpoint', () => {
    service.getUsers().subscribe(users => expect(users).toEqual([user]));

    const request = http.expectOne(`${API_URL}/admin/users`);
    expect(request.request.method).toBe('GET');
    request.flush([user]);
  });

  it('assigns the administrator role with a PUT request', () => {
    const updated: AdminUser = { ...user, role: 'ADMIN' };
    service.assignAdminRole(user.id).subscribe(result => expect(result).toEqual(updated));

    const request = http.expectOne(`${API_URL}/admin/users/11/role`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toBeNull();
    request.flush(updated);
  });
});
