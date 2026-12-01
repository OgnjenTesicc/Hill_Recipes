import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { of } from 'rxjs';

import { ProfilePage } from './profile-page';
import { ProfileService } from '../../../core/services/profile';
import { Profile } from '../../../shared/models/profile';

describe('ProfilePage', () => {

  let component: ProfilePage;
  let fixture: ComponentFixture<ProfilePage>;

  const mockProfile: Profile = {
    id: 1,
    username: 'testuser',
    profileImageUrl: null,
    region: 'Serbia',
    biography: 'I love cooking.',
    publishedRecipeCount: 0
  };

  beforeEach(async () => {

    await TestBed.configureTestingModule({
      declarations: [ProfilePage],
      providers: [
        {
          provide: ProfileService,
          useValue: {
            getMyProfile: () => of(mockProfile),
            getProfile: () => of(mockProfile)
          }
        },
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of(convertToParamMap({}))
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProfilePage);
    component = fixture.componentInstance;

    fixture.detectChanges();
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
});