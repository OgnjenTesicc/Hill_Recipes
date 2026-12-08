import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { RecipesModule } from '../recipes-module';
import { CreateRecipe } from './create-recipe';
import { RecipeService } from '../../../core/services/recipe';

import {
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
        preparationTime: 30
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
});