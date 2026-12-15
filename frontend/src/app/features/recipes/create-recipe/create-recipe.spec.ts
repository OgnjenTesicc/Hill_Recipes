
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { RecipesModule } from '../recipes-module';
import { CreateRecipe } from './create-recipe';
import { RecipeService } from '../../../core/services/recipe';

import {
  AvailableRecipeIngredient,
  RecipeType,
  RecipeResponse
} from '../../../shared/models/recipe';

describe('CreateRecipe', () => {

  let component: CreateRecipe;
  let fixture: ComponentFixture<CreateRecipe>;

  const mealTypes: RecipeType[] = [
    { id: 1, kind: 'MEAL', name: 'Deserti' }
  ];

  const dishTypes: RecipeType[] = [
    { id: 2, kind: 'DISH', name: 'Palacinke' }
  ];

  const dietTypes: RecipeType[] = [
    { id: 3, kind: 'DIET', name: 'Mrsna' }
  ];

  const availableIngredients: AvailableRecipeIngredient[] = [
    {
      id: 1,
      name: 'Flour',
      categoryId: 1,
      categoryName: 'Grains',
      unit: 'g',
      type: 'GENERIC',
      textColor: null,
      allergens: [
        {
          id: 1,
          name: 'Gluten',
          description: null
        }
      ]
    },
    {
      id: 2,
      name: 'Milk',
      categoryId: 2,
      categoryName: 'Dairy',
      unit: 'ml',
      type: 'GENERIC',
      textColor: null,
      allergens: [
        {
          id: 2,
          name: 'Milk',
          description: null
        }
      ]
    },
    {
      id: 3,
      name: 'Nutella',
      categoryId: 3,
      categoryName: 'Spreads',
      unit: 'g',
      type: 'BRANDED',
      textColor: '#8b4513',
      allergens: [
        {
          id: 2,
          name: 'Milk',
          description: null
        },
        {
          id: 3,
          name: 'Soy',
          description: null
        }
      ]
    },
    {
      id: 4,
      name: 'Salt',
      categoryId: 4,
      categoryName: 'Spices',
      unit: 'g',
      type: 'GENERIC',
      textColor: null,
      allergens: []
    }
  ];

  const recipeResponse: RecipeResponse = {
    id: 1,
    name: 'Palacinke',
    authorUsername: 'marko',
    mealTypeId: 1,
    dishTypeId: 2,
    dietTypeId: 3,
    servings: 4,
    preparationTime: 30,
    mainImageUrl: '/api/recipes/1/image',
    authorRegion: 'Srbija, Vojvodina',
    createdAt: '2026-12-08T12:00:00'
  };

  const recipeServiceMock = {
    getRecipeTypes: vi.fn(),
    getAvailableIngredients: vi.fn(),
    createRecipe: vi.fn()
  };

  const routerMock = {
    navigate: vi.fn()
  };

  beforeEach(async () => {

    vi.resetAllMocks();

    recipeServiceMock.getRecipeTypes.mockImplementation(
      (kind: string) => {

        if (kind === 'MEAL') {
          return of(mealTypes);
        }

        if (kind === 'DISH') {
          return of(dishTypes);
        }

        return of(dietTypes);
      }
    );

    recipeServiceMock.getAvailableIngredients.mockReturnValue(
      of(availableIngredients)
    );

    recipeServiceMock.createRecipe.mockReturnValue(
      of(recipeResponse)
    );

    vi.spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:test-image');

    vi.spyOn(URL, 'revokeObjectURL')
      .mockImplementation(() => undefined);

    await TestBed.configureTestingModule({
      imports: [RecipesModule],
      providers: [
        {
          provide: RecipeService,
          useValue: recipeServiceMock
        },
        {
          provide: Router,
          useValue: routerMock
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(CreateRecipe);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
    vi.restoreAllMocks();
  });

  function selectFile(file: File): void {

    component.onFileSelected({
      target: {
        files: [file],
        value: ''
      }
    } as unknown as Event);
  }

  function fillValidForm(): File {

    component.form.patchValue({
      name: 'Palacinke',
      mealTypeId: 1,
      dishTypeId: 2,
      dietTypeId: 3,
      servings: 4,
      preparationTime: 30
    });

    const image = new File(
      ['image content'],
      'recipe.png',
      { type: 'image/png' }
    );

    selectFile(image);

    return image;
  }

  function setIngredientQuantity(
    ingredientId: number,
    value: string
  ): void {

    const input = document.createElement('input');

    input.type = 'number';
    input.value = value;

    component.updateIngredientQuantity(
      ingredientId,
      { target: input } as unknown as Event
    );
  }

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should load all recipe types', () => {

    expect(component.mealTypes()).toEqual(mealTypes);
    expect(component.dishTypes()).toEqual(dishTypes);
    expect(component.dietTypes()).toEqual(dietTypes);

    expect(component.loading()).toBe(false);

    expect(recipeServiceMock.getRecipeTypes)
      .toHaveBeenCalledWith('MEAL');

    expect(recipeServiceMock.getRecipeTypes)
      .toHaveBeenCalledWith('DISH');

    expect(recipeServiceMock.getRecipeTypes)
      .toHaveBeenCalledWith('DIET');
  });

  it('should initially have an invalid form', () => {
    expect(component.form.invalid).toBe(true);
  });

  it('should reject an empty recipe name', () => {

    component.form.controls.name.setValue('');

    expect(component.form.controls.name.hasError('required'))
      .toBe(true);
  });

  it('should reject a name containing only spaces', () => {

    component.form.controls.name.setValue('   ');

    expect(component.form.controls.name.hasError('pattern'))
      .toBe(true);
  });

  it('should reject a name longer than 255 characters', () => {

    component.form.controls.name.setValue('a'.repeat(256));

    expect(component.form.controls.name.hasError('maxlength'))
      .toBe(true);
  });

  it('should reject zero servings', () => {

    component.form.controls.servings.setValue(0);

    expect(component.form.controls.servings.hasError('min'))
      .toBe(true);
  });

  it('should reject negative preparation time', () => {

    component.form.controls.preparationTime.setValue(-10);

    expect(
      component.form.controls.preparationTime.hasError('min')
    ).toBe(true);
  });

  it('should reject a decimal number of servings', () => {

    component.form.controls.servings.setValue(2.5);

    expect(component.form.controls.servings.hasError('pattern'))
      .toBe(true);
  });

  it('should select and preview a valid image', () => {

    const image = new File(
      ['image content'],
      'recipe.png',
      { type: 'image/png' }
    );

    selectFile(image);

    expect(component.form.controls.image.value).toBe(image);
    expect(component.imageError()).toBe('');
    expect(component.selectedFileName()).toBe('recipe.png');
    expect(component.imageUrl()).toBe('blob:test-image');
  });

  it('should reject an unsupported image type', () => {

    const file = new File(
      ['text content'],
      'invalid.txt',
      { type: 'text/plain' }
    );

    selectFile(file);

    expect(component.imageError())
      .toBe('Dozvoljeni formati su JPG i PNG.');

    expect(component.form.controls.image.value).toBeNull();
  });

  it('should reject an oversized image', () => {

    const image = new File(
      [new Uint8Array(5 * 1024 * 1024 + 1)],
      'large.png',
      { type: 'image/png' }
    );

    selectFile(image);

    expect(component.imageError())
      .toBe('Slika ne sme biti veća od 5 MB.');
  });

  it('should reject an empty image', () => {

    const image = new File(
      [],
      'empty.png',
      { type: 'image/png' }
    );

    selectFile(image);

    expect(component.imageError())
      .toBe('Izabrani fajl je prazan.');
  });

  it('should accept an image using drag and drop', () => {

    const image = new File(
      ['image content'],
      'recipe.jpg',
      { type: 'image/jpeg' }
    );

    const event = {
      preventDefault: vi.fn(),
      dataTransfer: {
        files: [image]
      }
    } as unknown as DragEvent;

    component.onDrop(event);

    expect(event.preventDefault).toHaveBeenCalled();
    expect(component.form.controls.image.value).toBe(image);
    expect(component.imageUrl()).toBe('blob:test-image');
    expect(component.dragging()).toBe(false);
  });

  it('should remove the selected image', () => {

    fillValidForm();

    component.removeImage();

    expect(component.form.controls.image.value).toBeNull();
    expect(component.imageUrl()).toBeNull();
    expect(component.selectedFileName()).toBe('');
    expect(component.form.invalid).toBe(true);

    expect(URL.revokeObjectURL)
      .toHaveBeenCalledWith('blob:test-image');
  });

  it('should accept a completely valid form', () => {

    fillValidForm();

    expect(component.form.valid).toBe(true);
  });

  it('should not submit an invalid form', () => {

    component.saveRecipe();

    expect(recipeServiceMock.createRecipe)
      .not.toHaveBeenCalled();

    expect(component.form.controls.name.touched).toBe(true);
  });

  it('should create a recipe and navigate to profile', () => {

    const image = fillValidForm();

    component.saveRecipe();

    expect(recipeServiceMock.createRecipe)
      .toHaveBeenCalledWith({
        name: 'Palacinke',
        mealTypeId: 1,
        dishTypeId: 2,
        dietTypeId: 3,
        servings: 4,
        preparationTime: 30,
        ingredients: []
      }, image);

    expect(routerMock.navigate)
      .toHaveBeenCalledWith(['/profile']);

    expect(component.saving()).toBe(false);
  });

  it('should display a backend error when saving fails', () => {

    fillValidForm();

    recipeServiceMock.createRecipe.mockReturnValue(
      throwError(() => ({
        status: 400,
        error: 'Neispravan recept.'
      }))
    );

    component.saveRecipe();

    expect(component.error()).toBe('Neispravan recept.');
    expect(component.saving()).toBe(false);

    expect(routerMock.navigate).not.toHaveBeenCalled();
  });

  it('should cancel recipe creation without saving', () => {

    component.cancel();

    expect(recipeServiceMock.createRecipe)
      .not.toHaveBeenCalled();

    expect(routerMock.navigate)
      .toHaveBeenCalledWith(['/profile']);
  });

  it('should release the preview URL when destroyed', () => {

    fillValidForm();

    fixture.destroy();

    expect(URL.revokeObjectURL)
      .toHaveBeenCalledWith('blob:test-image');
  });

  // Ingredient tests

  it('should load available ingredients from the server', () => {

    expect(recipeServiceMock.getAvailableIngredients)
      .toHaveBeenCalled();

    expect(component.availableIngredients())
      .toEqual(availableIngredients);

    expect(component.ingredientLoading()).toBe(false);
    expect(component.ingredientLoadError()).toBe('');
  });

  it('should filter ingredients by name ignoring case', () => {

    component.onIngredientSearch({
      target: { value: 'FLOUR' }
    } as unknown as Event);

    expect(component.filteredIngredients())
      .toEqual([availableIngredients[0]]);
  });

  it('should filter ingredients by category', () => {

    component.ingredientSearch.set('dairy');

    expect(component.filteredIngredients())
      .toEqual([availableIngredients[1]]);
  });

  it('should return an empty list when no ingredient matches', () => {

    component.ingredientSearch.set('unknown ingredient');

    expect(component.filteredIngredients()).toEqual([]);
  });

  it('should add an ingredient with optional quantity', () => {

    component.addIngredient(availableIngredients[0]);

    expect(component.selectedIngredients()).toEqual([
      {
        ingredient: availableIngredients[0],
        quantity: null
      }
    ]);

    expect(component.ingredientsValid()).toBe(true);
  });

  it('should reset the search after adding an ingredient', () => {

    component.ingredientSearch.set('flour');

    component.addIngredient(availableIngredients[0]);

    expect(component.ingredientSearch()).toBe('');
  });

  it('should prevent duplicate ingredients', () => {

    component.addIngredient(availableIngredients[0]);
    component.addIngredient(availableIngredients[0]);

    expect(component.selectedIngredients().length).toBe(1);
  });

  it('should exclude selected ingredients from available options', () => {

    component.addIngredient(availableIngredients[0]);

    expect(component.filteredIngredients().length).toBe(3);

    expect(component.filteredIngredients())
      .not.toContain(availableIngredients[0]);
  });

  it('should remove a selected ingredient', () => {

    component.addIngredient(availableIngredients[0]);
    component.addIngredient(availableIngredients[1]);

    component.removeIngredient(1);

    expect(component.selectedIngredients()).toEqual([
      {
        ingredient: availableIngredients[1],
        quantity: null
      }
    ]);

    expect(component.filteredIngredients())
      .toContain(availableIngredients[0]);
  });

  it('should accept a positive decimal quantity', () => {

    component.addIngredient(availableIngredients[0]);

    setIngredientQuantity(1, '250.5');

    expect(component.selectedIngredients()[0].quantity)
      .toBe(250.5);

    expect(component.ingredientsValid()).toBe(true);
  });

  it('should allow clearing an ingredient quantity', () => {

    component.addIngredient(availableIngredients[0]);

    setIngredientQuantity(1, '500');
    setIngredientQuantity(1, '');

    expect(component.selectedIngredients()[0].quantity)
      .toBeNull();

    expect(component.ingredientsValid()).toBe(true);
  });

  it('should reject a negative quantity', () => {

    component.addIngredient(availableIngredients[0]);

    setIngredientQuantity(1, '-10');

    expect(component.ingredientsValid()).toBe(false);
  });

  it('should reject a zero quantity', () => {

    component.addIngredient(availableIngredients[0]);

    setIngredientQuantity(1, '0');

    expect(component.ingredientsValid()).toBe(false);
  });

  it('should reject more than three decimal places', () => {

    component.addIngredient(availableIngredients[0]);

    setIngredientQuantity(1, '1.1234');

    expect(component.ingredientsValid()).toBe(false);
  });

  it('should reject more than nine integer digits', () => {

    component.addIngredient(availableIngredients[0]);

    setIngredientQuantity(1, '1000000000');

    expect(component.ingredientsValid()).toBe(false);
  });

  it('should accept the quantity boundaries', () => {

    expect(component.isQuantityValid(0.001)).toBe(true);

    expect(component.isQuantityValid(999999999.999))
      .toBe(true);

    expect(component.isQuantityValid(0.0001)).toBe(false);

    expect(component.isQuantityValid(NaN)).toBe(false);

    expect(component.isQuantityValid(Infinity)).toBe(false);
  });

  it('should derive allergens from selected ingredients', () => {

    component.addIngredient(availableIngredients[0]);
    component.addIngredient(availableIngredients[1]);

    expect(
      component.selectedAllergens().map(allergen => allergen.name)
    ).toEqual(['Gluten', 'Milk']);
  });

  it('should remove duplicate allergens', () => {

    component.addIngredient(availableIngredients[1]);
    component.addIngredient(availableIngredients[2]);

    expect(
      component.selectedAllergens().map(allergen => allergen.name)
    ).toEqual(['Milk', 'Soy']);
  });

  it('should update allergens after removing an ingredient', () => {

    component.addIngredient(availableIngredients[1]);
    component.addIngredient(availableIngredients[2]);

    component.removeIngredient(3);

    expect(
      component.selectedAllergens().map(allergen => allergen.name)
    ).toEqual(['Milk']);
  });

  it('should have no allergens for ingredients without allergens', () => {

    component.addIngredient(availableIngredients[3]);

    expect(component.selectedAllergens()).toEqual([]);
  });

  it('should preserve branded ingredient metadata', () => {

    component.addIngredient(availableIngredients[2]);

    const selected = component.selectedIngredients()[0];

    expect(selected.ingredient.type).toBe('BRANDED');

    expect(selected.ingredient.textColor)
      .toBe('#8b4513');
  });

  it('should display an error when loading ingredients fails', () => {

    recipeServiceMock.getAvailableIngredients.mockReturnValue(
      throwError(() => ({ status: 500 }))
    );

    component.loadIngredients();

    expect(component.ingredientLoading()).toBe(false);

    expect(component.ingredientLoadError())
      .toBe('Došlo je do greške pri učitavanju namirnica.');
  });

  it('should retry loading ingredients after an error', () => {

    recipeServiceMock.getAvailableIngredients.mockReturnValue(
      throwError(() => ({ status: 500 }))
    );

    component.loadIngredients();

    recipeServiceMock.getAvailableIngredients.mockReturnValue(
      of(availableIngredients)
    );

    component.loadIngredients();

    expect(component.ingredientLoadError()).toBe('');
    expect(component.ingredientLoading()).toBe(false);

    expect(component.availableIngredients())
      .toEqual(availableIngredients);
  });

  it('should submit selected ingredients with their quantities', () => {

    const image = fillValidForm();

    component.addIngredient(availableIngredients[0]);
    component.addIngredient(availableIngredients[3]);

    setIngredientQuantity(1, '500');

    component.saveRecipe();

    expect(recipeServiceMock.createRecipe)
      .toHaveBeenCalledWith({
        name: 'Palacinke',
        mealTypeId: 1,
        dishTypeId: 2,
        dietTypeId: 3,
        servings: 4,
        preparationTime: 30,
        ingredients: [
          {
            ingredientId: 1,
            quantity: 500
          },
          {
            ingredientId: 4,
            quantity: null
          }
        ]
      }, image);

    expect(routerMock.navigate)
      .toHaveBeenCalledWith(['/profile']);
  });

  it('should not submit a recipe with invalid ingredient quantities', () => {

    fillValidForm();

    component.addIngredient(availableIngredients[0]);

    setIngredientQuantity(1, '-100');

    component.saveRecipe();

    expect(recipeServiceMock.createRecipe)
      .not.toHaveBeenCalled();

    expect(component.error())
      .toBe('Proveri unete količine namirnica.');
  });

  it('should not submit while ingredients are loading', () => {

    fillValidForm();

    component.ingredientLoading.set(true);

    component.saveRecipe();

    expect(recipeServiceMock.createRecipe)
      .not.toHaveBeenCalled();
  });

  it('should not submit when ingredient loading fails', () => {

    fillValidForm();

    component.ingredientLoadError.set(
      'Došlo je do greške pri učitavanju namirnica.'
    );

    component.saveRecipe();

    expect(recipeServiceMock.createRecipe)
      .not.toHaveBeenCalled();

    expect(component.error())
      .toBe('Namirnice nisu uspešno učitane.');
  });
});
