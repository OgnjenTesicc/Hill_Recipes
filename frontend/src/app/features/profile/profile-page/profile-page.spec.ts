import { ComponentFixture, TestBed } from '@angular/core/testing';

import {
  ActivatedRoute,
  convertToParamMap,
  provideRouter,
  Router,
  RouterModule
} from '@angular/router';

import { BehaviorSubject, of, throwError } from 'rxjs';
import { MatDialog } from '@angular/material/dialog';
import { vi } from 'vitest';

import { ProfilePage } from './profile-page';
import { ProfileService } from '../../../core/services/profile';
import { RecipeService } from '../../../core/services/recipe';
import { AuthService } from '../../../core/services/auth';
import { RecipeCard } from '../../../shared/recipe-card/recipe-card';

import { Profile } from '../../../shared/models/profile';

import {
  RecipeResponse,
  RecipePageResponse
} from '../../../shared/models/recipe';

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

  const mockRecipe: RecipeResponse = {
    id: 1,
    name: 'Palacinke',
    authorUsername: 'testuser',
    mealTypeId: 1,
    dishTypeId: 2,
    dietTypeId: 3,
    servings: 4,
    preparationTime: 30,
    mainImageUrl: '/api/recipes/1/image',
    authorRegion: 'Serbia',
    createdAt: '2026-12-08T12:00:00'
  };

  const emptyPage: RecipePageResponse = {
    content: [],
    page: 0,
    size: 6,
    totalElements: 0,
    totalPages: 0,
    last: true
  };

  const profileServiceMock = {
    getMyProfile: vi.fn(),
    getProfile: vi.fn(),
    getProfileImage: vi.fn()
  };

  const recipeServiceMock = {
    getRecipesByAuthor: vi.fn(),
    getRecipeTypes: vi.fn(),
    getRecipeImage: vi.fn(),
    deleteRecipe: vi.fn()
  };

  const authServiceMock = {
    getUsername: vi.fn()
  };

  const dialogMock = { open: vi.fn() };

  beforeEach(async () => {

    vi.resetAllMocks();
    dialogMock.open.mockReturnValue({ afterClosed: () => of(true) });
    recipeServiceMock.deleteRecipe.mockReturnValue(of(undefined));

    profileServiceMock.getMyProfile.mockReturnValue(of(mockProfile));
    profileServiceMock.getProfile.mockReturnValue(of(mockProfile));

    authServiceMock.getUsername.mockReturnValue('testuser');

    recipeServiceMock.getRecipesByAuthor.mockReturnValue(
      of(emptyPage)
    );

    recipeServiceMock.getRecipeTypes.mockImplementation(
      (kind: string) => {

        if (kind === 'DISH') {
          return of([
            { id: 2, kind: 'DISH', name: 'Palacinke' }
          ]);
        }

        return of([
          { id: 3, kind: 'DIET', name: 'Mrsna' }
        ]);
      }
    );

    recipeServiceMock.getRecipeImage.mockReturnValue(
      of(new Blob(['image'], { type: 'image/png' }))
    );

    vi.spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:test-image');

    vi.spyOn(URL, 'revokeObjectURL')
      .mockImplementation(() => undefined);

    routeParams = new BehaviorSubject(convertToParamMap({}));

    await TestBed.configureTestingModule({
      declarations: [ProfilePage],
      imports: [RouterModule, RecipeCard],
      providers: [
        provideRouter([]),
        { provide: MatDialog, useValue: dialogMock },
        {
          provide: ProfileService,
          useValue: profileServiceMock
        },
        {
          provide: RecipeService,
          useValue: recipeServiceMock
        },
        {
          provide: AuthService,
          useValue: authServiceMock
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
    fixture.destroy();
    vi.restoreAllMocks();
  });

  function loadRecipePage(): void {

    recipeServiceMock.getRecipesByAuthor.mockReturnValue(
      of({
        ...emptyPage,
        content: [mockRecipe],
        totalElements: 1,
        totalPages: 1
      })
    );

    routeParams.next(convertToParamMap({}));

    fixture.detectChanges();
  }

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

  it('should show the password change link on the current user profile', () => {
    const link = fixture.nativeElement.querySelector('.change-password-button');

    expect(link).not.toBeNull();
    expect(link.getAttribute('href')).toBe('/profile/change-password');
  });

  it('should hide the edit button on another user profile', () => {

    routeParams.next(convertToParamMap({
      username: 'anotheruser'
    }));

    fixture.detectChanges();

    expect(component.isOwnProfile()).toBe(false);

    expect(fixture.nativeElement.querySelector('.edit-profile-button'))
      .toBeNull();

    expect(fixture.nativeElement.querySelector('.change-password-button'))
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

  // Recipe listing tests

  it('should load the first page of author recipes', () => {

    loadRecipePage();

    expect(recipeServiceMock.getRecipesByAuthor)
      .toHaveBeenCalledWith('testuser', 0, 6);

    expect(component.recipes().length).toBe(1);
    expect(component.recipes()[0].title).toBe('Palacinke');
    expect(component.recipes()[0].recipeType).toBe('Palacinke');
    expect(component.recipes()[0].diet).toBe('Mrsna');

    expect(fixture.nativeElement.querySelector('app-recipe-card'))
      .not.toBeNull();
  });

  it('should load the main recipe image', () => {

    loadRecipePage();

    expect(recipeServiceMock.getRecipeImage)
      .toHaveBeenCalledWith(1);

    expect(component.recipes()[0].imageUrl)
      .toBe('blob:test-image');
  });

  it('should display an empty recipe message', () => {

    expect(component.recipes().length).toBe(0);

    expect(fixture.nativeElement.querySelector('.empty-recipes'))
      .not.toBeNull();
  });

  it('should show recipe management buttons on own profile', () => {

    loadRecipePage();

    expect(fixture.nativeElement.querySelector('.add-recipe-button'))
      .not.toBeNull();

    const editButton = fixture.nativeElement.querySelector(
      '.edit-recipe-button'
    );

    const deleteButton = fixture.nativeElement.querySelector(
      '.delete-recipe-button'
    );

    expect(editButton).not.toBeNull();
    expect(deleteButton).not.toBeNull();

    expect(editButton.disabled).toBe(false);
    expect(deleteButton.disabled).toBe(false);
  });

  it('should navigate to edit a recipe from own profile', () => {

    loadRecipePage();

    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate')
      .mockResolvedValue(true);

    component.editRecipe(component.recipes()[0]);

    expect(navigate).toHaveBeenCalledWith(['/recipes', 1, 'edit']);
  });

  it('should delete a recipe and reload the profile recipe list', () => {

    loadRecipePage();

    component.profile.set({ ...mockProfile, publishedRecipeCount: 1 });

    recipeServiceMock.getRecipesByAuthor.mockReturnValue(of(emptyPage));

    component.deleteRecipe(component.recipes()[0]);

    expect(dialogMock.open).toHaveBeenCalled();
    expect(recipeServiceMock.deleteRecipe).toHaveBeenCalledWith(1);
    expect(component.recipes()).toEqual([]);
    expect(component.profile()?.publishedRecipeCount).toBe(0);
    expect(component.deletingRecipeId()).toBeNull();
  });

  it('should cancel recipe deletion from own profile', () => {

    loadRecipePage();

    dialogMock.open.mockReturnValue({ afterClosed: () => of(false) });

    component.deleteRecipe(component.recipes()[0]);

    expect(recipeServiceMock.deleteRecipe).not.toHaveBeenCalled();
    expect(component.recipes().length).toBe(1);
    expect(component.deletingRecipeId()).toBeNull();
  });

  it('should keep a recipe if deletion fails', () => {

    loadRecipePage();

    recipeServiceMock.deleteRecipe.mockReturnValue(
      throwError(() => ({ status: 500 }))
    );

    component.deleteRecipe(component.recipes()[0]);

    expect(component.recipes().length).toBe(1);
    expect(component.recipeActionError()).toBe(
      'Došlo je do greške pri brisanju recepta.'
    );
    expect(component.deletingRecipeId()).toBeNull();
  });

  it('should hide recipe management buttons on another profile', () => {

    loadRecipePage();

    profileServiceMock.getProfile.mockReturnValue(of({
      ...mockProfile,
      username: 'anotheruser'
    }));

    recipeServiceMock.getRecipesByAuthor.mockReturnValue(of({
      ...emptyPage,
      content: [{
        ...mockRecipe,
        authorUsername: 'anotheruser'
      }],
      totalElements: 1,
      totalPages: 1
    }));

    routeParams.next(convertToParamMap({
      username: 'anotheruser'
    }));

    fixture.detectChanges();

    expect(component.recipes().length).toBe(1);

    expect(recipeServiceMock.getRecipesByAuthor)
      .toHaveBeenCalledWith('anotheruser', 0, 6);

    expect(fixture.nativeElement.querySelector('.add-recipe-button'))
      .toBeNull();

    expect(fixture.nativeElement.querySelector('.edit-recipe-button'))
      .toBeNull();

    expect(fixture.nativeElement.querySelector('.delete-recipe-button'))
      .toBeNull();
  });

  it('should recognize own profile when accessed by username', () => {

    routeParams.next(convertToParamMap({
      username: 'testuser'
    }));

    fixture.detectChanges();

    expect(component.isOwnProfile()).toBe(true);
  });

  it('should append recipes when loading another page', () => {

    recipeServiceMock.getRecipesByAuthor.mockReturnValue(of({
      ...emptyPage,
      content: Array.from({ length: 6 }, (_, index) => ({
        ...mockRecipe,
        id: index + 1
      })),
      totalElements: 7,
      totalPages: 2,
      last: false
    }));

    routeParams.next(convertToParamMap({}));

    fixture.detectChanges();

    expect(component.recipes().length).toBe(6);
    expect(component.hasMoreRecipes()).toBe(true);

    expect(fixture.nativeElement.querySelector('.load-more-button'))
      .not.toBeNull();

    recipeServiceMock.getRecipesByAuthor.mockReturnValue(of({
      ...emptyPage,
      content: [{ ...mockRecipe, id: 7 }],
      page: 1,
      totalElements: 7,
      totalPages: 2,
      last: true
    }));

    component.loadMoreRecipes();

    fixture.detectChanges();

    expect(recipeServiceMock.getRecipesByAuthor)
      .toHaveBeenCalledWith('testuser', 1, 6);

    expect(component.recipes().length).toBe(7);
    expect(component.hasMoreRecipes()).toBe(false);

    expect(fixture.nativeElement.querySelector('.load-more-button'))
      .toBeNull();
  });

  it('should clear previous recipes when changing profiles', () => {

    loadRecipePage();

    expect(component.recipes().length).toBe(1);

    profileServiceMock.getProfile.mockReturnValue(of({
      ...mockProfile,
      username: 'anotheruser'
    }));

    recipeServiceMock.getRecipesByAuthor.mockReturnValue(
      of(emptyPage)
    );

    routeParams.next(convertToParamMap({
      username: 'anotheruser'
    }));

    fixture.detectChanges();

    expect(component.recipes().length).toBe(0);

    expect(recipeServiceMock.getRecipesByAuthor)
      .toHaveBeenCalledWith('anotheruser', 0, 6);

    expect(URL.revokeObjectURL)
      .toHaveBeenCalledWith('blob:test-image');
  });

  it('should display an error when recipe loading fails', () => {

    recipeServiceMock.getRecipesByAuthor.mockReturnValue(
      throwError(() => ({ status: 500 }))
    );

    routeParams.next(convertToParamMap({}));

    fixture.detectChanges();

    expect(component.recipesError())
      .toBe('Došlo je do greške pri učitavanju recepata.');

    expect(component.recipesLoading()).toBe(false);
  });

  it('should display recipes even if image loading fails', () => {

    recipeServiceMock.getRecipeImage.mockReturnValue(
      throwError(() => ({ status: 404 }))
    );

    loadRecipePage();

    expect(component.recipes().length).toBe(1);
    expect(component.recipes()[0].imageUrl).toBeUndefined();
    expect(component.recipesError()).toBe('');
  });
});
