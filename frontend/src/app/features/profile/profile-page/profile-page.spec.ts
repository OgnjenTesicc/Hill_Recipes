import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  convertToParamMap,
  provideRouter,
  RouterModule
} from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { ProfilePage } from './profile-page';
import { ProfileService } from '../../../core/services/profile';
import { Profile } from '../../../shared/models/profile';

describe('ProfilePage', () => {

  let component: ProfilePage;
  let fixture: ComponentFixture<ProfilePage>;
  let routeParams: BehaviorSubject<ReturnType<typeof convertToParamMap>>;

  const mockProfile: Profile = {
    id: 1,
    username: 'testuser',
    profileImageUrl: null,
    region: 'Serbia',
    biography: 'I love cooking.',
    publishedRecipeCount: 0
  };

  const profileServiceMock = {
    getMyProfile: vi.fn(),
    getProfile: vi.fn(),
    getProfileImage: vi.fn()
  };

  beforeEach(async () => {

    vi.resetAllMocks();

    profileServiceMock.getMyProfile.mockReturnValue(of(mockProfile));
    profileServiceMock.getProfile.mockReturnValue(of(mockProfile));

    routeParams = new BehaviorSubject(convertToParamMap({}));

    await TestBed.configureTestingModule({
      declarations: [ProfilePage],
      imports: [RouterModule],
      providers: [
        provideRouter([]),
        {
          provide: ProfileService,
          useValue: profileServiceMock
        },
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: routeParams.asObservable()
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProfilePage);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should load the user profile', () => {
    expect(component.profile()).toEqual(mockProfile);
    expect(component.loading()).toBe(false);
    expect(component.error()).toBe('');
  });

  it('should display the username', () => {
    expect(fixture.nativeElement.textContent)
      .toContain('testuser');
  });

  it('should display the region', () => {
    expect(fixture.nativeElement.textContent)
      .toContain('Serbia');
  });

  it('should display the biography', () => {
    expect(fixture.nativeElement.textContent)
      .toContain('I love cooking.');
  });

  it('should display the published recipe count', () => {
    expect(fixture.nativeElement.querySelector('.recipe-count strong')
      .textContent.trim()).toBe('0');
  });

  it('should hide the biography when it is not provided', () => {

    component.profile.set({
      ...mockProfile,
      biography: null
    });

    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.biography'))
      .toBeNull();
  });

  it('should show the edit button on the current user profile', () => {

    expect(component.isOwnProfile()).toBe(true);

    expect(fixture.nativeElement.querySelector('.edit-profile-button'))
      .not.toBeNull();
  });

  it('should hide the edit button on another user profile', () => {

    routeParams.next(convertToParamMap({
      username: 'anotheruser'
    }));

    fixture.detectChanges();

    expect(component.isOwnProfile()).toBe(false);

    expect(fixture.nativeElement.querySelector('.edit-profile-button'))
      .toBeNull();

    expect(profileServiceMock.getProfile)
      .toHaveBeenCalledWith('anotheruser');
  });

  it('should display the initial when the user has no image', () => {

    expect(fixture.nativeElement.querySelector('.profile-avatar span')
      .textContent.trim()).toBe('T');

    expect(fixture.nativeElement.querySelector('.profile-avatar img'))
      .toBeNull();
  });

  it('should load and display the profile image', () => {

    const image = new Blob(['image'], { type: 'image/png' });

    vi.spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:test-image');

    vi.spyOn(URL, 'revokeObjectURL')
      .mockImplementation(() => undefined);

    profileServiceMock.getMyProfile.mockReturnValue(of({
      ...mockProfile,
      profileImageUrl: '/api/profile/testuser/image'
    }));

    profileServiceMock.getProfileImage.mockReturnValue(of(image));

    routeParams.next(convertToParamMap({}));

    fixture.detectChanges();

    expect(profileServiceMock.getProfileImage)
      .toHaveBeenCalledWith('testuser');

    expect(component.imageUrl()).toBe('blob:test-image');

    expect(fixture.nativeElement.querySelector('.profile-avatar img'))
      .not.toBeNull();
  });

  it('should display the initial if image loading fails', () => {

    profileServiceMock.getMyProfile.mockReturnValue(of({
      ...mockProfile,
      profileImageUrl: '/api/profile/testuser/image'
    }));

    profileServiceMock.getProfileImage.mockReturnValue(
      throwError(() => ({ status: 404 }))
    );

    routeParams.next(convertToParamMap({}));

    fixture.detectChanges();

    expect(component.imageUrl()).toBeNull();

    expect(fixture.nativeElement.querySelector('.profile-avatar span')
      .textContent.trim()).toBe('T');
  });
});