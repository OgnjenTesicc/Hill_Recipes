
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';

import { BehaviorSubject, of, throwError, Subject } from 'rxjs';
import { vi } from 'vitest';

import { RecipeDetails } from './recipe-details';
import { RecipeService } from '../../../core/services/recipe';
import { AuthService } from '../../../core/services/auth';
import { RecipeDetailsResponse } from '../../../shared/models/recipe';
import { ReportButton } from '../../../shared/report-button/report-button';
import { ReportDialog } from '../../../shared/report-dialog/report-dialog';

describe('RecipeDetails', () => {

  let component: RecipeDetails;
  let fixture: ComponentFixture<RecipeDetails>;

  let routeParams: BehaviorSubject<
    ReturnType<typeof convertToParamMap>
  >;

  const mockRecipe: RecipeDetailsResponse = {
    id: 1,
    name: 'Palacinke',
    authorUsername: 'marko',
    mealType: 'Dorucak',
    dishType: 'Palacinke',
    dietType: 'Vegetarijanska',
    servings: 4,
    preparationTime: 30,
    mainImageUrl: '/api/recipes/1/image',
    authorRegion: 'Vojvodina',
    createdAt: '2026-12-14T12:00:00',
    ingredients: [],
    allergens: [],
    originCountry: null,
    originRegion: null,
    originCity: null,
    story: null,
    additionalImageUrls: [],
    videoUrl: null,
    uploadedVideoUrl: null
  };

  const recipeWithIngredients: RecipeDetailsResponse = {
    ...mockRecipe,

    ingredients: [
      {
        ingredientId: 1,
        name: 'Flour',
        quantity: 500,
        unit: 'g',
        type: 'GENERIC',
        textColor: null
      },
      {
        ingredientId: 2,
        name: 'Milk',
        quantity: 250.5,
        unit: 'ml',
        type: 'GENERIC',
        textColor: null
      },
      {
        ingredientId: 3,
        name: 'Nutella',
        quantity: 200,
        unit: 'g',
        type: 'BRANDED',
        textColor: '#8b4513'
      },
      {
        ingredientId: 4,
        name: 'Salt',
        quantity: null,
        unit: 'g',
        type: 'GENERIC',
        textColor: null
      }
    ],

    allergens: [
      {
        id: 1,
        name: 'Gluten',
        description: 'Contains gluten'
      },
      {
        id: 2,
        name: 'Milk',
        description: 'Contains milk'
      },
      {
        id: 3,
        name: 'Soy',
        description: null
      }
    ]
  };

  const recipeServiceMock = {
    getRecipeById: vi.fn(),
    getRecipeImage: vi.fn(),
    getAdditionalImage: vi.fn(),
    getRecipeVideo: vi.fn(),
    getStepImage: vi.fn(),
    deleteRecipe: vi.fn()
  };

  const authMock = { getUsername: vi.fn() };
  const routerMock = { navigate: vi.fn() };
  const dialogMock = { open: vi.fn() };

  beforeEach(async () => {

    vi.resetAllMocks();
    authMock.getUsername.mockReturnValue('marko');
    dialogMock.open.mockReturnValue({ afterClosed: () => of(true) });
    recipeServiceMock.deleteRecipe.mockReturnValue(of(undefined));

    recipeServiceMock.getRecipeById.mockReturnValue(
      of(mockRecipe)
    );

    recipeServiceMock.getRecipeImage.mockReturnValue(
      of(new Blob(['image'], { type: 'image/png' }))
    );

    vi.spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:test-image');

    vi.spyOn(URL, 'revokeObjectURL')
      .mockImplementation(() => undefined);

    routeParams = new BehaviorSubject(
      convertToParamMap({ id: '1' })
    );

    await TestBed.configureTestingModule({
      declarations: [RecipeDetails],
      imports: [CommonModule, MatButtonModule, ReportButton],
      providers: [
        { provide: Router, useValue: routerMock },
        { provide: AuthService, useValue: authMock },
        { provide: MatDialog, useValue: dialogMock },
        {
          provide: RecipeService,
          useValue: recipeServiceMock
        },
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: routeParams.asObservable()
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(RecipeDetails);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
    vi.restoreAllMocks();
  });

  function loadRecipe(recipe: RecipeDetailsResponse): void {

    recipeServiceMock.getRecipeById.mockReturnValue(
      of(recipe)
    );

    routeParams.next(
      convertToParamMap({ id: String(recipe.id) })
    );

    fixture.detectChanges();
  }

  it('should open the report form for the shown recipe', () => {

    dialogMock.open.mockReturnValue({ afterClosed: () => of(false) });

    loadRecipe({ ...mockRecipe, id: 5, name: 'Gulas', authorUsername: 'another-user' });

    fixture.nativeElement
      .querySelector('app-report-button button')
      .click();

    expect(dialogMock.open).toHaveBeenCalledWith(
      ReportDialog,
      expect.objectContaining({
        data: {
          contentType: 'RECIPE',
          contentId: 5,
          contentLabel: 'Gulas (recept)'
        }
      })
    );
  });

  it('should hide the report button from the author of the recipe', () => {

    expect(component.isOwnRecipe()).toBe(true);

    expect(
      fixture.nativeElement.querySelector('app-report-button')
    ).toBeNull();
  });

  it('should show edit and delete buttons only to the author', () => {

    expect(fixture.nativeElement.querySelector('.recipe-owner-actions'))
      .not.toBeNull();

    loadRecipe({ ...mockRecipe, authorUsername: 'another-user' });

    expect(fixture.nativeElement.querySelector('.recipe-owner-actions'))
      .toBeNull();

    component.editRecipe();
    component.deleteRecipe();

    expect(routerMock.navigate).not.toHaveBeenCalled();
    expect(dialogMock.open).not.toHaveBeenCalled();
    expect(recipeServiceMock.deleteRecipe).not.toHaveBeenCalled();
  });

  it('should navigate to the edit page', () => {

    component.editRecipe();

    expect(routerMock.navigate)
      .toHaveBeenCalledWith(['/recipes', 1, 'edit']);
  });

  it('should delete an own recipe after confirmation', () => {

    component.deleteRecipe();

    expect(dialogMock.open).toHaveBeenCalled();
    expect(recipeServiceMock.deleteRecipe).toHaveBeenCalledWith(1);
    expect(routerMock.navigate).toHaveBeenCalledWith(['/profile']);
    expect(component.deleting()).toBe(false);
  });

  it('should not delete a recipe when confirmation is cancelled', () => {

    dialogMock.open.mockReturnValue({ afterClosed: () => of(false) });

    component.deleteRecipe();

    expect(recipeServiceMock.deleteRecipe).not.toHaveBeenCalled();
    expect(routerMock.navigate).not.toHaveBeenCalled();
    expect(component.deleting()).toBe(false);
  });

  it('should allow retrying if recipe deletion fails', () => {

    recipeServiceMock.deleteRecipe.mockReturnValue(
      throwError(() => ({ status: 500 }))
    );

    component.deleteRecipe();

    expect(component.deleteError()).toBe(
      'Došlo je do greške pri brisanju recepta.'
    );
    expect(component.deleting()).toBe(false);
    expect(component.recipe()).toEqual(mockRecipe);
    expect(routerMock.navigate).not.toHaveBeenCalled();
  });

  it('should not send duplicate delete requests', () => {

    const pending = new Subject<void>();
    recipeServiceMock.deleteRecipe.mockReturnValue(pending);

    component.deleteRecipe();
    component.deleteRecipe();

    expect(recipeServiceMock.deleteRecipe).toHaveBeenCalledTimes(1);
    expect(component.deleting()).toBe(true);

    pending.next();
    pending.complete();

    expect(component.deleting()).toBe(false);
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should load recipe details by id', () => {

    expect(recipeServiceMock.getRecipeById)
      .toHaveBeenCalledWith(1);

    expect(component.recipe()).toEqual(mockRecipe);
    expect(component.loading()).toBe(false);
    expect(component.error()).toBe('');
  });

  it('should display recipe information', () => {

    const content = fixture.nativeElement.textContent;

    expect(content).toContain('Palacinke');
    expect(content).toContain('marko');
    expect(content).toContain('Dorucak');
    expect(content).toContain('Vegetarijanska');
    expect(content).toContain('Vojvodina');
    expect(content).toContain('30 min');

    expect(
      fixture.nativeElement.querySelectorAll('.stat-item strong')[1]
        .textContent.trim()
    ).toBe('4');
  });

  it('should load and display the recipe image', () => {

    expect(recipeServiceMock.getRecipeImage)
      .toHaveBeenCalledWith(1);

    expect(component.imageUrl()).toBe('blob:test-image');

    expect(
      fixture.nativeElement.querySelector('.recipe-image img')
    ).not.toBeNull();
  });

  it('should hide the author region when it is missing', () => {

    loadRecipe({
      ...mockRecipe,
      authorRegion: null
    });

    expect(
      fixture.nativeElement.querySelector('.recipe-region')
    ).toBeNull();
  });

  it('should display a message when the recipe does not exist', () => {

    recipeServiceMock.getRecipeById.mockReturnValue(
      throwError(() => ({ status: 404 }))
    );

    routeParams.next(convertToParamMap({ id: '999' }));

    fixture.detectChanges();

    expect(component.recipe()).toBeNull();
    expect(component.loading()).toBe(false);

    expect(component.error())
      .toBe('Recept nije pronađen.');

    expect(fixture.nativeElement.textContent)
      .toContain('Recept nije pronađen.');
  });

  it('should display an error when loading fails', () => {

    recipeServiceMock.getRecipeById.mockReturnValue(
      throwError(() => ({ status: 500 }))
    );

    routeParams.next(convertToParamMap({ id: '1' }));

    fixture.detectChanges();

    expect(component.loading()).toBe(false);

    expect(component.error())
      .toBe('Došlo je do greške pri učitavanju recepta.');
  });

  it('should reject an invalid recipe id', () => {

    recipeServiceMock.getRecipeById.mockClear();

    routeParams.next(
      convertToParamMap({ id: 'invalid' })
    );

    fixture.detectChanges();

    expect(recipeServiceMock.getRecipeById)
      .not.toHaveBeenCalled();

    expect(component.error())
      .toBe('Recept nije pronađen.');
  });

  it('should display the recipe even if image loading fails', () => {

    recipeServiceMock.getRecipeImage.mockReturnValue(
      throwError(() => ({ status: 404 }))
    );

    routeParams.next(convertToParamMap({ id: '1' }));

    fixture.detectChanges();

    expect(component.recipe()).toEqual(mockRecipe);
    expect(component.imageUrl()).toBeNull();
    expect(component.error()).toBe('');

    expect(
      fixture.nativeElement.querySelector('.recipe-image')
    ).toBeNull();
  });

  it('should display a loading message while waiting for the recipe', () => {

    const pendingRecipe =
      new Subject<RecipeDetailsResponse>();

    recipeServiceMock.getRecipeById.mockReturnValue(
      pendingRecipe.asObservable()
    );

    routeParams.next(convertToParamMap({ id: '1' }));

    fixture.detectChanges();

    expect(component.loading()).toBe(true);

    expect(fixture.nativeElement.textContent)
      .toContain('Učitavanje recepta...');

    pendingRecipe.next(mockRecipe);
    pendingRecipe.complete();

    fixture.detectChanges();

    expect(component.loading()).toBe(false);
  });

  it('should load another recipe when the route changes', () => {

    const secondRecipe: RecipeDetailsResponse = {
      ...mockRecipe,
      id: 2,
      name: 'Pica'
    };

    loadRecipe(secondRecipe);

    expect(recipeServiceMock.getRecipeById)
      .toHaveBeenCalledWith(2);

    expect(component.recipe()).toEqual(secondRecipe);

    expect(URL.revokeObjectURL)
      .toHaveBeenCalledWith('blob:test-image');

    expect(fixture.nativeElement.textContent)
      .toContain('Pica');
  });

  it('should release the image URL when destroyed', () => {

    fixture.destroy();

    expect(URL.revokeObjectURL)
      .toHaveBeenCalledWith('blob:test-image');
  });

  // Ingredient and allergen tests

  it('should display all recipe ingredients', () => {

    loadRecipe(recipeWithIngredients);

    const ingredients =
      fixture.nativeElement.querySelectorAll(
        '.ingredient-item'
      );

    expect(ingredients.length).toBe(4);

    expect(ingredients[0].textContent).toContain('Flour');
    expect(ingredients[1].textContent).toContain('Milk');
    expect(ingredients[2].textContent).toContain('Nutella');
    expect(ingredients[3].textContent).toContain('Salt');
  });

  it('should display ingredient quantities and units', () => {

    loadRecipe(recipeWithIngredients);

    const quantities =
      fixture.nativeElement.querySelectorAll(
        '.ingredient-quantity'
      );

    expect(quantities.length).toBe(3);

    expect(quantities[0].textContent.trim())
      .toMatch(/500\s+g/);

    expect(quantities[1].textContent.trim())
      .toMatch(/250[.,]5\s+ml/);

    expect(quantities[2].textContent.trim())
      .toMatch(/200\s+g/);
  });

  it('should hide quantity when it is not provided', () => {

    loadRecipe(recipeWithIngredients);

    const ingredients =
      fixture.nativeElement.querySelectorAll(
        '.ingredient-item'
      );

    const salt = ingredients[3];

    expect(salt.textContent).toContain('Salt');

    expect(
      salt.querySelector('.ingredient-quantity')
    ).toBeNull();
  });

  it('should display branded ingredients using their text color', () => {

    loadRecipe(recipeWithIngredients);

    const ingredients =
      fixture.nativeElement.querySelectorAll(
        '.ingredient-name'
      );

    const brandedIngredient =
      ingredients[2] as HTMLElement;

    expect(brandedIngredient.textContent?.trim())
      .toBe('Nutella');

    expect(brandedIngredient.style.color)
      .toMatch(/^(#8b4513|rgb\(139,\s*69,\s*19\))$/i);

    const genericIngredient =
      ingredients[0] as HTMLElement;

    expect(genericIngredient.style.color).toBe('');
  });

  it('should display allergens as highlighted chips', () => {

    loadRecipe(recipeWithIngredients);

    const chips =
      fixture.nativeElement.querySelectorAll(
        '.allergen-chip'
      );

    expect(chips.length).toBe(3);

    expect(chips[0].textContent.trim()).toBe('Gluten');
    expect(chips[1].textContent.trim()).toBe('Milk');
    expect(chips[2].textContent.trim()).toBe('Soy');

    expect(chips[0].getAttribute('title'))
      .toBe('Contains gluten');

    expect(chips[2].getAttribute('title'))
      .toBe('Soy');
  });

  it('should hide empty ingredient and allergen sections', () => {

    loadRecipe(recipeWithIngredients);

    expect(
      fixture.nativeElement.querySelector('.recipe-ingredients')
    ).not.toBeNull();

    expect(
      fixture.nativeElement.querySelector('.recipe-allergens')
    ).not.toBeNull();

    loadRecipe(mockRecipe);

    expect(
      fixture.nativeElement.querySelector('.recipe-ingredients')
    ).toBeNull();

    expect(
      fixture.nativeElement.querySelector('.recipe-allergens')
    ).toBeNull();
  });


  // Recipe media, origin and story tests

  const recipeWithMedia: RecipeDetailsResponse = {
    ...mockRecipe,

    originCountry: 'Italy',
    originRegion: 'Campania',
    originCity: 'Naples',

    story: 'Traditional Neapolitan recipe.\nFamily tradition.',

    additionalImageUrls: [
      '/api/recipes/1/images/0',
      '/api/recipes/1/images/1'
    ],

    uploadedVideoUrl: '/api/recipes/1/video'
  };

  function mockAdditionalImages(): void {

    recipeServiceMock.getAdditionalImage.mockReturnValue(
      of(new Blob(
        ['additional image'],
        { type: 'image/png' }
      ))
    );
  }

  function mockUploadedVideo(): void {

    recipeServiceMock.getRecipeVideo.mockReturnValue(
      of(new Blob(
        ['video content'],
        { type: 'video/mp4' }
      ))
    );
  }

  it('should display the complete recipe origin', () => {

    loadRecipe({
      ...mockRecipe,
      originCountry: 'Italy',
      originRegion: 'Campania',
      originCity: 'Naples'
    });

    expect(component.hasOrigin()).toBe(true);

    expect(component.origin())
      .toBe('Naples, Campania, Italy');

    const originSection =
      fixture.nativeElement.querySelector('.recipe-origin');

    expect(originSection).not.toBeNull();

    expect(originSection.textContent).toContain('Italy');
    expect(originSection.textContent).toContain('Campania');
    expect(originSection.textContent).toContain('Naples');

    expect(
      originSection.querySelectorAll('.origin-item').length
    ).toBe(3);
  });

  it('should display a partially defined recipe origin', () => {

    loadRecipe({
      ...mockRecipe,
      originCity: 'Subotica'
    });

    expect(component.hasOrigin()).toBe(true);
    expect(component.origin()).toBe('Subotica');

    expect(
      fixture.nativeElement.querySelectorAll('.origin-item').length
    ).toBe(1);
  });

  it('should display recipe origin separately from author region', () => {

    loadRecipe({
      ...mockRecipe,
      authorRegion: 'Vojvodina',
      originCountry: 'Italy'
    });

    const authorRegion =
      fixture.nativeElement.querySelector('.recipe-region');

    const origin =
      fixture.nativeElement.querySelector('.recipe-origin');

    expect(authorRegion.textContent)
      .toContain('Vojvodina');

    expect(origin.textContent)
      .toContain('Italy');

    expect(origin.textContent)
      .not.toContain('Vojvodina');
  });

  it('should hide the origin section when origin is missing', () => {

    expect(component.hasOrigin()).toBe(false);
    expect(component.origin()).toBe('');

    expect(
      fixture.nativeElement.querySelector('.recipe-origin')
    ).toBeNull();
  });

  it('should display the recipe story', () => {

    const story =
      'Traditional recipe passed down through generations.';

    loadRecipe({
      ...mockRecipe,
      story
    });

    const storyElement =
      fixture.nativeElement.querySelector('.story-content');

    expect(storyElement).not.toBeNull();

    expect(storyElement.textContent.trim())
      .toBe(story);
  });

  it('should preserve line breaks in the recipe story', () => {

    const story =
      'First paragraph.\n\nSecond paragraph.';

    loadRecipe({
      ...mockRecipe,
      story
    });

    const storyElement =
      fixture.nativeElement.querySelector('.story-content');

    expect(storyElement.textContent.trim())
      .toBe(story);
  });

  it('should hide the story section when the story is missing', () => {

    expect(
      fixture.nativeElement.querySelector('.recipe-story')
    ).toBeNull();
  });

  it('should load and display all additional recipe images', () => {

    mockAdditionalImages();

    loadRecipe({
      ...mockRecipe,

      additionalImageUrls: [
        '/api/recipes/1/images/0',
        '/api/recipes/1/images/1'
      ]
    });

    expect(recipeServiceMock.getAdditionalImage)
      .toHaveBeenCalledTimes(2);

    expect(recipeServiceMock.getAdditionalImage)
      .toHaveBeenCalledWith(1, 0);

    expect(recipeServiceMock.getAdditionalImage)
      .toHaveBeenCalledWith(1, 1);

    expect(component.additionalImages().length)
      .toBe(2);

    expect(
      fixture.nativeElement.querySelectorAll(
        '.gallery-item img'
      ).length
    ).toBe(2);
  });

  it('should preserve additional image order', () => {

    const firstImage = new Subject<Blob>();
    const secondImage = new Subject<Blob>();

    recipeServiceMock.getAdditionalImage
      .mockImplementation(
        (_id: number, index: number) =>
          index === 0
            ? firstImage.asObservable()
            : secondImage.asObservable()
      );

    loadRecipe({
      ...mockRecipe,

      additionalImageUrls: [
        '/api/recipes/1/images/0',
        '/api/recipes/1/images/1'
      ]
    });

    secondImage.next(
      new Blob(['second'], { type: 'image/png' })
    );

    secondImage.complete();

    expect(component.additionalImages()[0].loading)
      .toBe(true);

    expect(component.additionalImages()[1].loading)
      .toBe(false);

    firstImage.next(
      new Blob(['first'], { type: 'image/png' })
    );

    firstImage.complete();

    fixture.detectChanges();

    expect(
      component.additionalImages().map(image => image.index)
    ).toEqual([0, 1]);

    const captions =
      fixture.nativeElement.querySelectorAll(
        '.gallery-item figcaption'
      );

    expect(captions[0].textContent.trim())
      .toBe('Fotografija 1');

    expect(captions[1].textContent.trim())
      .toBe('Fotografija 2');
  });

  it('should display a loading message for pending additional images', () => {

    const pendingImage = new Subject<Blob>();

    recipeServiceMock.getAdditionalImage.mockReturnValue(
      pendingImage.asObservable()
    );

    loadRecipe({
      ...mockRecipe,
      additionalImageUrls: [
        '/api/recipes/1/images/0'
      ]
    });

    expect(component.additionalImages()[0].loading)
      .toBe(true);

    expect(fixture.nativeElement.textContent)
      .toContain('Učitavanje fotografije...');

    pendingImage.next(
      new Blob(['image'], { type: 'image/png' })
    );

    pendingImage.complete();

    fixture.detectChanges();

    expect(component.additionalImages()[0].loading)
      .toBe(false);

    expect(
      fixture.nativeElement.querySelector('.gallery-item img')
    ).not.toBeNull();
  });

  it('should display an error when an additional image is unavailable', () => {

    recipeServiceMock.getAdditionalImage.mockReturnValue(
      throwError(() => ({ status: 404 }))
    );

    loadRecipe({
      ...mockRecipe,

      additionalImageUrls: [
        '/api/recipes/1/images/0'
      ]
    });

    expect(component.additionalImages()[0].error)
      .toBe(true);

    expect(component.additionalImages()[0].loading)
      .toBe(false);

    expect(component.additionalImages()[0].url)
      .toBeNull();

    expect(component.error()).toBe('');

    expect(fixture.nativeElement.textContent)
      .toContain('Fotografija nije dostupna.');
  });

  it('should display other images when one additional image fails', () => {

    recipeServiceMock.getAdditionalImage
      .mockImplementation(
        (_id: number, index: number) =>

          index === 0
            ? throwError(() => ({ status: 404 }))
            : of(new Blob(
                ['image'],
                { type: 'image/png' }
              ))
      );

    loadRecipe({
      ...mockRecipe,

      additionalImageUrls: [
        '/api/recipes/1/images/0',
        '/api/recipes/1/images/1'
      ]
    });

    expect(component.additionalImages()[0].error)
      .toBe(true);

    expect(component.additionalImages()[1].error)
      .toBe(false);

    expect(
      fixture.nativeElement.querySelectorAll(
        '.gallery-item img'
      ).length
    ).toBe(1);

    expect(component.recipe()).not.toBeNull();
    expect(component.error()).toBe('');
  });

  it('should hide the gallery when no additional images exist', () => {

    expect(component.additionalImages().length)
      .toBe(0);

    expect(recipeServiceMock.getAdditionalImage)
      .not.toHaveBeenCalled();

    expect(
      fixture.nativeElement.querySelector('.recipe-gallery')
    ).toBeNull();
  });

  it('should load and display an uploaded recipe video', () => {

    mockUploadedVideo();

    loadRecipe({
      ...mockRecipe,
      uploadedVideoUrl: '/api/recipes/1/video'
    });

    expect(recipeServiceMock.getRecipeVideo)
      .toHaveBeenCalledWith(1);

    expect(component.videoLoading()).toBe(false);
    expect(component.videoError()).toBe('');
    expect(component.videoUrl()).toBe('blob:test-image');

    const video =
      fixture.nativeElement.querySelector(
        '.recipe-video-player video'
      );

    expect(video).not.toBeNull();

    expect(video.hasAttribute('controls'))
      .toBe(true);
  });

  it('should display a loading message while waiting for a video', () => {

    const pendingVideo = new Subject<Blob>();

    recipeServiceMock.getRecipeVideo.mockReturnValue(
      pendingVideo.asObservable()
    );

    loadRecipe({
      ...mockRecipe,
      uploadedVideoUrl: '/api/recipes/1/video'
    });

    expect(component.videoLoading()).toBe(true);

    expect(fixture.nativeElement.textContent)
      .toContain('Učitavanje videa...');

    pendingVideo.next(
      new Blob(['video'], { type: 'video/mp4' })
    );

    pendingVideo.complete();

    fixture.detectChanges();

    expect(component.videoLoading()).toBe(false);

    expect(
      fixture.nativeElement.querySelector(
        '.recipe-video-player video'
      )
    ).not.toBeNull();
  });

  it('should display an error when video loading fails', () => {

    recipeServiceMock.getRecipeVideo.mockReturnValue(
      throwError(() => ({ status: 404 }))
    );

    loadRecipe({
      ...mockRecipe,
      uploadedVideoUrl: '/api/recipes/1/video'
    });

    expect(component.videoLoading()).toBe(false);
    expect(component.videoUrl()).toBeNull();

    expect(component.videoError())
      .toBe('Došlo je do greške pri učitavanju videa.');

    expect(fixture.nativeElement.textContent)
      .toContain(
        'Došlo je do greške pri učitavanju videa.'
      );

    expect(component.error()).toBe('');
  });

  it('should handle video playback errors', () => {

    mockUploadedVideo();

    loadRecipe({
      ...mockRecipe,
      uploadedVideoUrl: '/api/recipes/1/video'
    });

    const video =
      fixture.nativeElement.querySelector(
        '.recipe-video-player video'
      ) as HTMLVideoElement;

    video.dispatchEvent(new Event('error'));

    fixture.detectChanges();

    expect(component.videoUrl()).toBeNull();

    expect(component.videoError())
      .toBe('Video nije moguće reprodukovati.');

    expect(URL.revokeObjectURL)
      .toHaveBeenCalledWith('blob:test-image');
  });

  it('should display an external video link', () => {

    loadRecipe({
      ...mockRecipe,
      videoUrl: 'https://example.com/video.mp4'
    });

    const link =
      fixture.nativeElement.querySelector(
        '.external-video-link'
      );

    expect(link).not.toBeNull();

    expect(link.getAttribute('href'))
      .toBe('https://example.com/video.mp4');

    expect(link.getAttribute('target'))
      .toBe('_blank');

    expect(link.getAttribute('rel'))
      .toBe('noopener noreferrer');

    expect(recipeServiceMock.getRecipeVideo)
      .not.toHaveBeenCalled();
  });

  it('should hide the video section when no video exists', () => {

    expect(component.videoUrl()).toBeNull();
    expect(component.videoLoading()).toBe(false);

    expect(recipeServiceMock.getRecipeVideo)
      .not.toHaveBeenCalled();

    expect(
      fixture.nativeElement.querySelector('.recipe-video')
    ).toBeNull();
  });

  it('should display all populated optional recipe sections', () => {

    mockAdditionalImages();
    mockUploadedVideo();

    loadRecipe(recipeWithMedia);

    const selectors = [
      '.recipe-origin',
      '.recipe-gallery',
      '.recipe-video',
      '.recipe-story'
    ];

    for (const selector of selectors) {

      expect(
        fixture.nativeElement.querySelector(selector)
      ).not.toBeNull();
    }
  });

  it('should clear all optional media when changing recipes', () => {

    mockAdditionalImages();
    mockUploadedVideo();

    loadRecipe(recipeWithMedia);

    vi.mocked(URL.revokeObjectURL).mockClear();

    loadRecipe({
      ...mockRecipe,
      id: 2,
      name: 'Pica'
    });

    expect(component.additionalImages()).toEqual([]);
    expect(component.videoUrl()).toBeNull();
    expect(component.videoError()).toBe('');
    expect(component.videoLoading()).toBe(false);

    expect(component.hasOrigin()).toBe(false);

    expect(URL.revokeObjectURL)
      .toHaveBeenCalledTimes(4);

    expect(
      fixture.nativeElement.querySelector('.recipe-gallery')
    ).toBeNull();

    expect(
      fixture.nativeElement.querySelector('.recipe-video')
    ).toBeNull();

    expect(
      fixture.nativeElement.querySelector('.recipe-story')
    ).toBeNull();
  });

  it('should ignore pending media from the previous recipe', () => {

    const pendingImage = new Subject<Blob>();
    const pendingVideo = new Subject<Blob>();

    recipeServiceMock.getAdditionalImage.mockReturnValue(
      pendingImage.asObservable()
    );

    recipeServiceMock.getRecipeVideo.mockReturnValue(
      pendingVideo.asObservable()
    );

    loadRecipe({
      ...mockRecipe,
      additionalImageUrls: [
        '/api/recipes/1/images/0'
      ],
      uploadedVideoUrl: '/api/recipes/1/video'
    });

    loadRecipe({
      ...mockRecipe,
      id: 2,
      name: 'Pica'
    });

    pendingImage.next(
      new Blob(['old image'], { type: 'image/png' })
    );

    pendingVideo.next(
      new Blob(['old video'], { type: 'video/mp4' })
    );

    pendingImage.complete();
    pendingVideo.complete();

    expect(component.recipe()?.id).toBe(2);

    expect(component.additionalImages()).toEqual([]);
    expect(component.videoUrl()).toBeNull();
  });

  it('should release all media URLs when destroyed', () => {

    mockAdditionalImages();
    mockUploadedVideo();

    loadRecipe(recipeWithMedia);

    vi.mocked(URL.revokeObjectURL).mockClear();

    fixture.destroy();

    expect(URL.revokeObjectURL)
      .toHaveBeenCalledTimes(4);
  });

  const recipeWithSteps: RecipeDetailsResponse = {
  ...mockRecipe,

  steps: [
    {
      id: 2,
      stepOrder: 2,
      title: 'Bake dough',
      description: 'Bake for 25 minutes',
      preparationType: 'BAKING',
      duration: 25,
      imageUrls: []
    },
    {
      id: 1,
      stepOrder: 1,
      title: 'Prepare dough',
      description: 'Mix ingredients',
      preparationType: 'NO_HEAT',
      duration: null,
      imageUrls: [
        '/api/recipes/1/steps/1/images/0',
        '/api/recipes/1/steps/1/images/1'
      ]
    }
  ]
};

it('should display preparation steps in the correct order', () => {

  recipeServiceMock.getStepImage.mockReturnValue(
    of(new Blob(['step image'], { type: 'image/png' }))
  );

  loadRecipe(recipeWithSteps);

  const steps = fixture.nativeElement
    .querySelectorAll('.recipe-step');

  expect(steps.length).toBe(2);

  expect(steps[0].textContent)
    .toContain('Prepare dough');

  expect(steps[1].textContent)
    .toContain('Bake dough');

  expect(steps[0].textContent)
    .toContain('Priprema bez termičke obrade');

  expect(steps[1].textContent)
    .toContain('Pečenje');

  expect(steps[1].textContent)
    .toContain('25 min');

  expect(
    steps[0].querySelector('.step-duration')
  ).toBeNull();
});

it('should hide preparation steps when there are none', () => {

  loadRecipe({
    ...mockRecipe,
    steps: []
  });

  expect(
    fixture.nativeElement.querySelector('.recipe-steps')
  ).toBeNull();

  expect(recipeServiceMock.getStepImage)
    .not.toHaveBeenCalled();
});

it('should load multiple images for a preparation step', () => {

  recipeServiceMock.getStepImage.mockReturnValue(
    of(new Blob(['step image'], { type: 'image/png' }))
  );

  loadRecipe(recipeWithSteps);

  expect(recipeServiceMock.getStepImage)
    .toHaveBeenCalledWith(1, 1, 0);

  expect(recipeServiceMock.getStepImage)
    .toHaveBeenCalledWith(1, 1, 1);

  expect(recipeServiceMock.getStepImage)
    .toHaveBeenCalledTimes(2);

  expect(component.getStepImages(1).length)
    .toBe(2);

  expect(component.getStepImages(2).length)
    .toBe(0);

  expect(
    fixture.nativeElement.querySelectorAll(
      '.recipe-steps .gallery-item img'
    ).length
  ).toBe(2);
});

it('should display a loading state for pending step images', () => {

  const pendingImage = new Subject<Blob>();

  recipeServiceMock.getStepImage.mockReturnValue(
    pendingImage.asObservable()
  );

  loadRecipe(recipeWithSteps);

  expect(component.getStepImages(1)[0].loading)
    .toBe(true);

  expect(
    fixture.nativeElement.querySelector('.recipe-steps')
      .textContent
  ).toContain('Učitavanje fotografije...');

  pendingImage.complete();
});

it('should display an error when a step image cannot be loaded', () => {

  recipeServiceMock.getStepImage.mockReturnValue(
    throwError(() => ({ status: 404 }))
  );

  loadRecipe(recipeWithSteps);

  expect(component.getStepImages(1)[0].error)
    .toBe(true);

  expect(component.getStepImages(1)[0].loading)
    .toBe(false);

  expect(
    fixture.nativeElement.querySelector('.recipe-steps')
      .textContent
  ).toContain('Fotografija nije dostupna.');
});

it('should clear step images when changing recipes', () => {

  recipeServiceMock.getStepImage.mockReturnValue(
    of(new Blob(['step image'], { type: 'image/png' }))
  );

  loadRecipe(recipeWithSteps);

  vi.mocked(URL.revokeObjectURL).mockClear();

  loadRecipe({
    ...mockRecipe,
    id: 2,
    steps: []
  });

  expect(component.stepImages()).toEqual([]);

  expect(
    fixture.nativeElement.querySelector('.recipe-steps')
  ).toBeNull();

  expect(URL.revokeObjectURL)
    .toHaveBeenCalledTimes(3);
});

it('should ignore pending step images from the previous recipe', () => {

  const pendingImage = new Subject<Blob>();

  recipeServiceMock.getStepImage.mockReturnValue(
    pendingImage.asObservable()
  );

  loadRecipe(recipeWithSteps);

  loadRecipe({
    ...mockRecipe,
    id: 2,
    steps: []
  });

  pendingImage.next(
    new Blob(['old image'], { type: 'image/png' })
  );

  pendingImage.complete();

  expect(component.recipe()?.id).toBe(2);

  expect(component.stepImages()).toEqual([]);
});

});
