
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
    createdAt: '2026-12-14T12:00:00',
    ingredients: [],
    allergens: []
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

  function loadRecipe(recipe: RecipeDetailsResponse): void {

    recipeServiceMock.getRecipeById.mockReturnValue(
      of(recipe)
    );

    routeParams.next(
      convertToParamMap({ id: String(recipe.id) })
    );

    fixture.detectChanges();
  }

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
});
