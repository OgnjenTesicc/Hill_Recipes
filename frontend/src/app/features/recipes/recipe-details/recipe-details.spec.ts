import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, convertToParamMap } from '@angular/router';

import { BehaviorSubject, of, throwError, Subject } from 'rxjs';
import { vi } from 'vitest';

import { RecipeDetails } from './recipe-details';
import { RecipeService } from '../../../core/services/recipe';
import { RecipeDetailsResponse } from '../../../shared/models/recipe';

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
    createdAt: '2026-12-14T12:00:00'
  };

  const recipeServiceMock = {
    getRecipeById: vi.fn(),
    getRecipeImage: vi.fn()
  };

  beforeEach(async () => {

    vi.resetAllMocks();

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
      imports: [CommonModule],
      providers: [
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

    recipeServiceMock.getRecipeById.mockReturnValue(
      of({
        ...mockRecipe,
        authorRegion: null
      })
    );

    routeParams.next(convertToParamMap({ id: '1' }));

    fixture.detectChanges();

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

    routeParams.next(convertToParamMap({ id: 'invalid' }));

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

    const pendingRecipe = new Subject<RecipeDetailsResponse>();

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

    const secondRecipe = {
      ...mockRecipe,
      id: 2,
      name: 'Pica'
    };

    recipeServiceMock.getRecipeById.mockReturnValue(
      of(secondRecipe)
    );

    routeParams.next(convertToParamMap({ id: '2' }));

    fixture.detectChanges();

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
});