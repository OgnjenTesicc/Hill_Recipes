import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';

import { ProfileService } from './profile';
import { Profile } from '../../shared/models/profile';
import { API_URL } from '../api';

describe('ProfileService', () => {

  let service: ProfileService;
  let httpMock: HttpTestingController;

  const mockProfile: Profile = {
    id: 1,
    username: 'testuser',
    profileImageUrl: null,
    region: 'Serbia',
    biography: 'I love cooking.',
    publishedRecipeCount: 0
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(ProfileService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should change the password with a PUT request', () => {
    let completed = false;

    service.changePassword('OldPassword123', 'NewPassword456')
      .subscribe({ complete: () => { completed = true; } });

    const request = httpMock.expectOne(`${API_URL}/profile/password`);

    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({
      oldPassword: 'OldPassword123',
      newPassword: 'NewPassword456'
    });

    request.flush(null, { status: 204, statusText: 'No Content' });
    expect(completed).toBe(true);
  });

  it('should retrieve the current user profile', () => {

    service.getMyProfile().subscribe(profile => {
      expect(profile).toEqual(mockProfile);
    });

    const request = httpMock.expectOne(`${API_URL}/profile`);

    expect(request.request.method).toBe('GET');

    request.flush(mockProfile);
  });

  it('should retrieve another user profile', () => {

    service.getProfile('testuser').subscribe(profile => {
      expect(profile).toEqual(mockProfile);
    });

    const request = httpMock.expectOne(
      `${API_URL}/profile/testuser`
    );

    expect(request.request.method).toBe('GET');

    request.flush(mockProfile);
  });

  it('should return an error for a non-existing user', () => {

    service.getProfile('unknown').subscribe({
      next: () => {
        throw new Error('Expected a 404 error');
      },
      error: error => {
        expect(error.status).toBe(404);
      }
    });

    const request = httpMock.expectOne(
      `${API_URL}/profile/unknown`
    );

    request.flush('User not found', {
      status: 404,
      statusText: 'Not Found'
    });
  });

    it('should update profile without an image', () => {

    service.updateProfile('Serbia', 'New biography')
      .subscribe(profile => {
        expect(profile).toEqual(mockProfile);
      });

    const request = httpMock.expectOne(`${API_URL}/profile`);

    expect(request.request.method).toBe('PUT');

    const body = request.request.body as FormData;

    expect(body.get('region')).toBe('Serbia');
    expect(body.get('biography')).toBe('New biography');
    expect(body.has('image')).toBe(false);
    expect(body.has('username')).toBe(false);

    request.flush(mockProfile);
  });

  it('should update profile with an image', () => {

    const image = new File(
      ['image content'],
      'profile.png',
      { type: 'image/png' }
    );

    service.updateProfile('Serbia', 'New biography', image)
      .subscribe(profile => {
        expect(profile).toEqual(mockProfile);
      });

    const request = httpMock.expectOne(`${API_URL}/profile`);

    expect(request.request.method).toBe('PUT');

    const body = request.request.body as FormData;

    expect(body.get('region')).toBe('Serbia');
    expect(body.get('biography')).toBe('New biography');
    expect(body.get('image')).toEqual(image);

    request.flush(mockProfile);
  });

  it('should retrieve a profile image as a blob', () => {

    const image = new Blob(
      ['image content'],
      { type: 'image/png' }
    );

    service.getProfileImage('testuser').subscribe(response => {
      expect(response).toEqual(image);
    });

    const request = httpMock.expectOne(
      `${API_URL}/profile/testuser/image`
    );

    expect(request.request.method).toBe('GET');
    expect(request.request.responseType).toBe('blob');

    request.flush(image);
  });

  it('should return an error when profile update fails', () => {

    service.updateProfile('Serbia', 'Biography').subscribe({
      next: () => {
        throw new Error('Expected an error');
      },
      error: error => {
        expect(error.status).toBe(400);
      }
    });

    const request = httpMock.expectOne(`${API_URL}/profile`);

    request.flush('Invalid profile data', {
      status: 400,
      statusText: 'Bad Request'
    });
  });

});
