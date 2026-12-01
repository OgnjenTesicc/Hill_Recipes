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
});