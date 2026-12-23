
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { RecipesModule } from '../recipes-module';
import { CreateRecipe } from './create-recipe';
import { RecipeService } from '../../../core/services/recipe';
import { AuthService } from '../../../core/services/auth';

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
    createRecipe: vi.fn(),
    updateRecipe: vi.fn(),
    getRecipeById: vi.fn(),
    getRecipeImage: vi.fn(),
    getAdditionalImage: vi.fn(),
    getStepImage: vi.fn(),
    getRecipeVideo: vi.fn()
  };

  const routerMock = {
    navigate: vi.fn()
  };

  const routeMock = { snapshot: { paramMap: convertToParamMap({}) } };
  const authMock = { getUsername: vi.fn() };
  const dialogMock = { open: vi.fn() };

  beforeEach(async () => {

    vi.resetAllMocks();
    routeMock.snapshot.paramMap = convertToParamMap({});
    authMock.getUsername.mockReturnValue('marko');
    dialogMock.open.mockReturnValue({ afterClosed: () => of(true) });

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
        },
        { provide: ActivatedRoute, useValue: routeMock },
        { provide: AuthService, useValue: authMock },
        { provide: MatDialog, useValue: dialogMock }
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

  function openEditForm(authorUsername = 'marko'): void {

    fixture.destroy();

    routeMock.snapshot.paramMap = convertToParamMap({ id: '1' });

    recipeServiceMock.getRecipeById.mockReturnValue(of({
      ...recipeResponse,
      authorUsername,
      mealType: 'Deserti',
      dishType: 'Palacinke',
      dietType: 'Mrsna',
      ingredients: [{
        ingredientId: 1,
        name: 'Flour',
        quantity: 200,
        unit: 'g',
        type: 'GENERIC',
        textColor: null
      }],
      allergens: [],
      originCountry: 'Srbija',
      originRegion: null,
      originCity: null,
      story: 'Original story',
      additionalImageUrls: ['/api/recipes/1/images/0'],
      videoUrl: null,
      uploadedVideoUrl: '/api/recipes/1/video',
      steps: [{
        id: 20,
        stepOrder: 1,
        title: 'Bake',
        description: 'Bake the dough',
        preparationType: 'BAKING',
        duration: 25,
        imageUrls: ['/api/recipes/1/steps/1/images/0']
      }]
    }));

    const image = new Blob(['image'], { type: 'image/png' });

    recipeServiceMock.getRecipeImage.mockReturnValue(of(image));
    recipeServiceMock.getAdditionalImage.mockReturnValue(of(image));
    recipeServiceMock.getStepImage.mockReturnValue(of(image));
    recipeServiceMock.getRecipeVideo.mockReturnValue(
      of(new Blob(['video'], { type: 'video/mp4' }))
    );
    recipeServiceMock.updateRecipe.mockReturnValue(of(recipeResponse));

    fixture = TestBed.createComponent(CreateRecipe);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  it('should prefill the edit form', () => {

    openEditForm();

    expect(component.isEditMode).toBe(true);
    expect(component.editReady()).toBe(true);
    expect(component.form.valid).toBe(true);
    expect(component.form.controls.name.value).toBe('Palacinke');
    expect(component.mediaForm.controls.originCountry.value).toBe('Srbija');
    expect(component.selectedIngredients()[0].quantity).toBe(200);
    expect(component.stepsForm.at(0).controls.id.value).toBe(20);
    expect(component.stepsForm.at(0).controls.duration.value).toBe(25);
    expect(component.additionalImages().length).toBe(1);
    expect(component.videoMode()).toBe('file');
  });

  it('should retain existing media and submit confirmed edits', () => {

    openEditForm();

    component.form.controls.name.setValue('Updated recipe');
    component.saveRecipe();

    expect(dialogMock.open).toHaveBeenCalled();
    expect(recipeServiceMock.updateRecipe).toHaveBeenCalledWith(
      1,
      expect.objectContaining({
        name: 'Updated recipe',
        retainedAdditionalImageIndexes: [0],
        retainUploadedVideo: true,
        steps: [expect.objectContaining({
          id: 20,
          retainedImageIndexes: [0],
          images: []
        })]
      }),
      null, [], null
    );

    expect(recipeServiceMock.createRecipe).not.toHaveBeenCalled();
    expect(routerMock.navigate).toHaveBeenCalledWith(['/recipes', 1]);
  });

  it('should not submit cancelled edits', () => {

    openEditForm();
    dialogMock.open.mockReturnValue({ afterClosed: () => of(false) });

    component.saveRecipe();

    expect(recipeServiceMock.updateRecipe).not.toHaveBeenCalled();
    expect(component.saving()).toBe(false);
  });

  it('should not allow editing another author recipe', () => {

    openEditForm('other');

    expect(component.editReady()).toBe(false);
    expect(component.error()).toBe(
      'Možete izmeniti samo sopstveni recept.'
    );

    component.saveRecipe();

    expect(recipeServiceMock.updateRecipe).not.toHaveBeenCalled();
    expect(recipeServiceMock.getRecipeImage).not.toHaveBeenCalled();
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
        ingredients: [],
        originCountry: undefined,
        originRegion: undefined,
        originCity: undefined,
        story: undefined,
        videoUrl: undefined
      }, image, [], null);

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
      ],
      originCountry: undefined,
      originRegion: undefined,
      originCity: undefined,
      story: undefined,
      videoUrl: undefined
    }, image, [], null);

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


  // Recipe media, origin and story tests

  function createAdditionalImage(
    name = 'additional.png'
  ): File {

    return new File(
      ['image content'],
      name,
      { type: 'image/png' }
    );
  }

  function createVideo(): File {

    return new File(
      ['video content'],
      'recipe.mp4',
      { type: 'video/mp4' }
    );
  }

  function selectAdditionalImages(files: File[]): void {

    component.onAdditionalImagesSelected({
      target: {
        files,
        value: ''
      }
    } as unknown as Event);
  }

  function selectVideo(file: File): void {

    component.onVideoSelected({
      target: {
        files: [file],
        value: ''
      }
    } as unknown as Event);
  }

  it('should initially have valid optional media fields', () => {

    expect(component.mediaForm.valid).toBe(true);
    expect(component.mediaValid()).toBe(true);

    expect(component.additionalImages()).toEqual([]);
    expect(component.selectedVideo()).toBeNull();
    expect(component.videoMode()).toBe('none');
  });

  it('should select and preview multiple additional images', () => {

    const firstImage = createAdditionalImage('first.png');
    const secondImage = createAdditionalImage('second.png');

    selectAdditionalImages([firstImage, secondImage]);

    expect(component.additionalImages().length).toBe(2);

    expect(component.additionalImages()[0].file)
      .toBe(firstImage);

    expect(component.additionalImages()[1].file)
      .toBe(secondImage);

    expect(component.additionalImages()[0].previewUrl)
      .toBe('blob:test-image');

    expect(component.additionalImagesError()).toBe('');
  });

  it('should preserve previously selected additional images', () => {

    const firstImage = createAdditionalImage('first.png');
    const secondImage = createAdditionalImage('second.png');

    selectAdditionalImages([firstImage]);
    selectAdditionalImages([secondImage]);

    expect(
      component.additionalImages().map(image => image.file)
    ).toEqual([firstImage, secondImage]);
  });

  it('should accept additional images using drag and drop', () => {

    const image = createAdditionalImage();

    const event = {
      preventDefault: vi.fn(),
      dataTransfer: {
        files: [image]
      }
    } as unknown as DragEvent;

    component.onAdditionalImagesDragOver(event);

    expect(component.additionalImagesDragging())
      .toBe(true);

    component.onAdditionalImagesDrop(event);

    expect(event.preventDefault).toHaveBeenCalled();

    expect(component.additionalImages()[0].file)
      .toBe(image);

    expect(component.additionalImagesDragging())
      .toBe(false);
  });

  it('should remove an additional image and release its URL', () => {

    const firstImage = createAdditionalImage('first.png');
    const secondImage = createAdditionalImage('second.png');

    selectAdditionalImages([firstImage, secondImage]);

    component.removeAdditionalImage(0);

    expect(component.additionalImages().length).toBe(1);

    expect(component.additionalImages()[0].file)
      .toBe(secondImage);

    expect(URL.revokeObjectURL)
      .toHaveBeenCalledWith('blob:test-image');
  });

  it('should accept ten additional images', () => {

    const images = Array.from(
      { length: 10 },
      (_, index) => createAdditionalImage(
        `image-${index}.png`
      )
    );

    selectAdditionalImages(images);

    expect(component.additionalImages().length).toBe(10);
    expect(component.additionalImagesError()).toBe('');
  });

  it('should reject more than ten additional images', () => {

    const images = Array.from(
      { length: 11 },
      (_, index) => createAdditionalImage(
        `image-${index}.png`
      )
    );

    selectAdditionalImages(images);

    expect(component.additionalImages().length).toBe(0);

    expect(component.additionalImagesError())
      .toBe('Možeš dodati najviše 10 dodatnih fotografija.');

    expect(component.mediaValid()).toBe(false);
  });

  it('should preserve selected images when the limit is exceeded', () => {

    const images = Array.from(
      { length: 10 },
      (_, index) => createAdditionalImage(
        `image-${index}.png`
      )
    );

    selectAdditionalImages(images);

    selectAdditionalImages([
      createAdditionalImage('extra.png')
    ]);

    expect(component.additionalImages().length).toBe(10);

    expect(component.additionalImagesError())
      .not.toBe('');
  });

  it('should reject an unsupported additional image type', () => {

    const image = new File(
      ['text content'],
      'invalid.txt',
      { type: 'text/plain' }
    );

    selectAdditionalImages([image]);

    expect(component.additionalImages().length).toBe(0);

    expect(component.additionalImagesError())
      .toContain('JPG ili PNG format');
  });

  it('should reject an oversized additional image', () => {

    const image = createAdditionalImage('large.png');

    Object.defineProperty(image, 'size', {
      value: 5 * 1024 * 1024 + 1
    });

    selectAdditionalImages([image]);

    expect(component.additionalImages().length).toBe(0);

    expect(component.additionalImagesError())
      .toContain('5 MB');
  });

  it('should reject an empty additional image', () => {

    const image = new File(
      [],
      'empty.png',
      { type: 'image/png' }
    );

    selectAdditionalImages([image]);

    expect(component.additionalImages().length).toBe(0);

    expect(component.additionalImagesError())
      .toContain('je prazna');
  });

  it('should reject the entire batch if one additional image is invalid', () => {

    const validImage = createAdditionalImage();

    const invalidImage = new File(
      ['invalid content'],
      'invalid.txt',
      { type: 'text/plain' }
    );

    selectAdditionalImages([
      validImage,
      invalidImage
    ]);

    expect(component.additionalImages().length).toBe(0);
    expect(component.additionalImagesError()).not.toBe('');
  });

  it('should dismiss an additional image validation error', () => {

    const invalidImage = new File(
      [],
      'empty.png',
      { type: 'image/png' }
    );

    selectAdditionalImages([invalidImage]);

    expect(component.mediaValid()).toBe(false);

    component.dismissAdditionalImagesError();

    expect(component.additionalImagesError()).toBe('');
    expect(component.mediaValid()).toBe(true);
  });

  it('should select and preview an MP4 video', () => {

    const video = createVideo();

    component.setVideoMode('file');

    selectVideo(video);

    expect(component.selectedVideo()).toBe(video);
    expect(component.videoMode()).toBe('file');
    expect(component.videoPreviewUrl()).toBe('blob:test-image');
    expect(component.videoError()).toBe('');
  });

  it('should accept a video using drag and drop', () => {

    const video = createVideo();

    component.setVideoMode('file');

    const event = {
      preventDefault: vi.fn(),
      dataTransfer: {
        files: [video]
      }
    } as unknown as DragEvent;

    component.onVideoDragOver(event);

    expect(component.videoDragging()).toBe(true);

    component.onVideoDrop(event);

    expect(event.preventDefault).toHaveBeenCalled();
    expect(component.selectedVideo()).toBe(video);
    expect(component.videoDragging()).toBe(false);
  });

  it('should reject multiple dropped videos', () => {

    component.setVideoMode('file');

    const event = {
      preventDefault: vi.fn(),
      dataTransfer: {
        files: [
          createVideo(),
          createVideo()
        ]
      }
    } as unknown as DragEvent;

    component.onVideoDrop(event);

    expect(component.selectedVideo()).toBeNull();

    expect(component.videoError())
      .toBe('Možeš dodati samo jedan video.');
  });

  it('should reject an unsupported video format', () => {

    component.setVideoMode('file');

    const video = new File(
      ['video content'],
      'recipe.avi',
      { type: 'video/x-msvideo' }
    );

    selectVideo(video);

    expect(component.selectedVideo()).toBeNull();

    expect(component.videoError())
      .toBe('Dozvoljen je samo MP4 video format.');
  });

  it('should reject a video larger than 50 MB', () => {

    component.setVideoMode('file');

    const video = createVideo();

    Object.defineProperty(video, 'size', {
      value: 50 * 1024 * 1024 + 1
    });

    selectVideo(video);

    expect(component.selectedVideo()).toBeNull();

    expect(component.videoError())
      .toBe('Video ne sme biti veći od 50 MB.');
  });

  it('should reject an empty video', () => {

    component.setVideoMode('file');

    const video = new File(
      [],
      'empty.mp4',
      { type: 'video/mp4' }
    );

    selectVideo(video);

    expect(component.selectedVideo()).toBeNull();

    expect(component.videoError())
      .toBe('Izabrani video je prazan.');
  });

  it('should remove a selected video and release its URL', () => {

    component.setVideoMode('file');

    selectVideo(createVideo());

    component.removeVideo();

    expect(component.selectedVideo()).toBeNull();
    expect(component.videoPreviewUrl()).toBeNull();
    expect(component.videoError()).toBe('');

    expect(URL.revokeObjectURL)
      .toHaveBeenCalledWith('blob:test-image');
  });

  it('should remove the uploaded video when switching to link mode', () => {

    component.setVideoMode('file');

    selectVideo(createVideo());

    component.setVideoMode('link');

    expect(component.videoMode()).toBe('link');
    expect(component.selectedVideo()).toBeNull();
    expect(component.videoPreviewUrl()).toBeNull();

    expect(URL.revokeObjectURL)
      .toHaveBeenCalledWith('blob:test-image');
  });

  it('should clear the video link when switching to file mode', () => {

    component.setVideoMode('link');

    component.mediaForm.controls.videoUrl.setValue(
      'https://example.com/video.mp4'
    );

    component.setVideoMode('file');

    expect(component.videoMode()).toBe('file');

    expect(component.mediaForm.controls.videoUrl.value)
      .toBe('');
  });

  it('should clear the video link when selecting no video', () => {

    component.setVideoMode('link');

    component.mediaForm.controls.videoUrl.setValue(
      'https://example.com/video.mp4'
    );

    component.setVideoMode('none');

    expect(component.videoMode()).toBe('none');

    expect(component.mediaForm.controls.videoUrl.value)
      .toBe('');

    expect(component.mediaValid()).toBe(true);
  });

  it('should accept HTTP and HTTPS video links', () => {

    component.setVideoMode('link');

    const links = [
      'http://example.com/video.mp4',
      'https://example.com/video.mp4',
      '  https://example.com/video.mp4  '
    ];

    for (const link of links) {

      component.mediaForm.controls.videoUrl.setValue(link);

      expect(component.isVideoUrlValid()).toBe(true);
    }
  });

  it('should reject invalid or unsupported video links', () => {

    component.setVideoMode('link');

    const links = [
      'invalid-link',
      'ftp://example.com/video.mp4',
      'javascript:alert(1)',
      'https://user:password@example.com/video',
      'https://example.com/my video.mp4'
    ];

    for (const link of links) {

      component.mediaForm.controls.videoUrl.setValue(link);

      expect(component.isVideoUrlValid()).toBe(false);
      expect(component.mediaValid()).toBe(false);
    }
  });

  it('should allow an empty optional video link', () => {

    component.setVideoMode('link');

    component.mediaForm.controls.videoUrl.setValue('   ');

    expect(component.isVideoUrlValid()).toBe(true);
    expect(component.mediaValid()).toBe(true);
  });

  it('should accept a partially entered recipe origin', () => {

    component.mediaForm.controls.originCity.setValue(
      'Subotica'
    );

    expect(component.mediaForm.valid).toBe(true);
    expect(component.mediaValid()).toBe(true);
  });

  it('should validate the maximum length of origin fields', () => {

    const controls = [
      component.mediaForm.controls.originCountry,
      component.mediaForm.controls.originRegion,
      component.mediaForm.controls.originCity
    ];

    for (const control of controls) {

      control.setValue('a'.repeat(255));

      expect(control.valid).toBe(true);

      control.setValue('a'.repeat(256));

      expect(control.hasError('maxlength')).toBe(true);

      control.reset('');
    }
  });

  it('should validate the maximum recipe story length', () => {

    const control = component.mediaForm.controls.story;

    control.setValue('a'.repeat(10000));

    expect(control.valid).toBe(true);

    control.setValue('a'.repeat(10001));

    expect(control.hasError('maxlength')).toBe(true);
    expect(component.mediaValid()).toBe(false);
  });

  it('should validate the maximum video link length', () => {

    component.setVideoMode('link');

    const control = component.mediaForm.controls.videoUrl;

    control.setValue('a'.repeat(2049));

    expect(control.hasError('maxlength')).toBe(true);
    expect(component.mediaValid()).toBe(false);
  });

  it('should submit a recipe with additional images and video', () => {

    const mainImage = fillValidForm();

    const firstImage = createAdditionalImage('first.png');
    const secondImage = createAdditionalImage('second.png');
    const video = createVideo();

    selectAdditionalImages([
      firstImage,
      secondImage
    ]);

    component.setVideoMode('file');

    selectVideo(video);

    component.mediaForm.patchValue({
      originCountry: '  Italy  ',
      originRegion: 'Campania',
      originCity: 'Naples',
      story: '  Traditional recipe.  '
    });

    component.saveRecipe();

    expect(recipeServiceMock.createRecipe)
      .toHaveBeenCalledWith({
        name: 'Palacinke',
        mealTypeId: 1,
        dishTypeId: 2,
        dietTypeId: 3,
        servings: 4,
        preparationTime: 30,
        ingredients: [],
        originCountry: 'Italy',
        originRegion: 'Campania',
        originCity: 'Naples',
        story: 'Traditional recipe.',
        videoUrl: undefined
      },
      mainImage,
      [firstImage, secondImage],
      video);

    expect(routerMock.navigate)
      .toHaveBeenCalledWith(['/profile']);
  });

  it('should submit a recipe with a video link instead of a file', () => {

    const mainImage = fillValidForm();

    component.setVideoMode('link');

    component.mediaForm.controls.videoUrl.setValue(
      '  https://example.com/video.mp4  '
    );

    component.saveRecipe();

    expect(recipeServiceMock.createRecipe)
      .toHaveBeenCalledWith({
        name: 'Palacinke',
        mealTypeId: 1,
        dishTypeId: 2,
        dietTypeId: 3,
        servings: 4,
        preparationTime: 30,
        ingredients: [],
        originCountry: undefined,
        originRegion: undefined,
        originCity: undefined,
        story: undefined,
        videoUrl: 'https://example.com/video.mp4'
      },
      mainImage,
      [],
      null);
  });

  it('should not submit a recipe with an invalid video link', () => {

    fillValidForm();

    component.setVideoMode('link');

    component.mediaForm.controls.videoUrl.setValue(
      'invalid-link'
    );

    component.saveRecipe();

    expect(recipeServiceMock.createRecipe)
      .not.toHaveBeenCalled();

    expect(component.error())
      .toBe(
        'Proveri unete medije, poreklo i priču o receptu.'
      );
  });

  it('should not submit a recipe with invalid optional text fields', () => {

    fillValidForm();

    component.mediaForm.controls.story.setValue(
      'a'.repeat(10001)
    );

    component.saveRecipe();

    expect(recipeServiceMock.createRecipe)
      .not.toHaveBeenCalled();

    expect(component.mediaForm.controls.story.touched)
      .toBe(true);
  });

  it('should not submit while a media validation error exists', () => {

    fillValidForm();

    selectAdditionalImages([
      new File([], 'empty.png', { type: 'image/png' })
    ]);

    component.saveRecipe();

    expect(recipeServiceMock.createRecipe)
      .not.toHaveBeenCalled();
  });

  it('should display a Serbian error message for HTTP 413', () => {

    fillValidForm();

    recipeServiceMock.createRecipe.mockReturnValue(
      throwError(() => ({
        status: 413,
        error: 'Uploaded file or request exceeds the allowed size'
      }))
    );

    component.saveRecipe();

    expect(component.error()).toBe(
      'Veličina fajla ili ukupna veličina zahteva prelazi dozvoljeno ograničenje.'
    );

    expect(component.saving()).toBe(false);

    expect(routerMock.navigate)
      .not.toHaveBeenCalled();
  });

  it('should prevent media changes while saving', () => {

    component.saving.set(true);

    selectAdditionalImages([
      createAdditionalImage()
    ]);

    selectVideo(createVideo());

    component.setVideoMode('link');

    expect(component.additionalImages().length).toBe(0);
    expect(component.selectedVideo()).toBeNull();
    expect(component.videoMode()).toBe('none');
  });

  it('should release all media preview URLs when destroyed', () => {

    fillValidForm();

    selectAdditionalImages([
      createAdditionalImage('first.png'),
      createAdditionalImage('second.png')
    ]);

    component.setVideoMode('file');

    selectVideo(createVideo());

    vi.mocked(URL.revokeObjectURL).mockClear();

    fixture.destroy();

    expect(URL.revokeObjectURL)
      .toHaveBeenCalledTimes(4);
  });


  it('should initially have no preparation steps', () => {

    expect(component.stepsForm.length).toBe(0);
    expect(component.stepsForm.valid).toBe(true);
  });

  it('should add multiple preparation steps', () => {

    component.addStep();
    component.addStep();
    component.addStep();

    expect(component.stepsForm.length).toBe(3);
    expect(component.stepsForm.invalid).toBe(true);
  });

  it('should remove a preparation step', () => {

    component.addStep();
    component.addStep();

    const second = component.stepsForm.at(1);

    component.removeStep(0);

    expect(component.stepsForm.length).toBe(1);
    expect(component.stepsForm.at(0)).toBe(second);
  });

  it('should change the order of preparation steps', () => {

    component.addStep();
    component.addStep();

    const first = component.stepsForm.at(0);
    const second = component.stepsForm.at(1);

    first.controls.title.setValue('First step');
    second.controls.title.setValue('Second step');

    component.moveStep(1, -1);

    expect(component.stepsForm.at(0)).toBe(second);
    expect(component.stepsForm.at(1)).toBe(first);

    expect(component.stepsForm.at(0).controls.title.value)
      .toBe('Second step');

    expect(component.stepsForm.at(1).controls.title.value)
      .toBe('First step');
  });

  it('should not move steps outside the list', () => {

    component.addStep();
    component.addStep();

    const first = component.stepsForm.at(0);
    const second = component.stepsForm.at(1);

    component.moveStep(0, -1);
    component.moveStep(1, 1);

    expect(component.stepsForm.at(0)).toBe(first);
    expect(component.stepsForm.at(1)).toBe(second);
  });

  it('should require title and description', () => {

    component.addStep();

    const step = component.stepsForm.at(0);

    expect(step.controls.title.hasError('required')).toBe(true);

    expect(step.controls.description.hasError('required'))
      .toBe(true);

    step.controls.title.setValue('   ');
    step.controls.description.setValue('   ');

    expect(step.controls.title.invalid).toBe(true);
    expect(step.controls.description.invalid).toBe(true);
  });

  it('should require duration for all applicable preparation types', () => {

    component.addStep();

    const step = component.stepsForm.at(0);

    for (const type of component.preparationTypes) {

      step.controls.preparationType.setValue(type.value);

      const required =
        type.value !== 'NO_HEAT' &&
        type.value !== 'OTHER';

      expect(step.controls.duration.hasError('required'))
        .toBe(required);
    }
  });

  it('should update duration validation when preparation type changes', () => {

    component.addStep();

    const step = component.stepsForm.at(0);

    step.controls.preparationType.setValue('BAKING');
    expect(step.controls.duration.invalid).toBe(true);

    step.controls.preparationType.setValue('NO_HEAT');
    expect(step.controls.duration.valid).toBe(true);

    step.controls.preparationType.setValue('FRYING');
    expect(step.controls.duration.invalid).toBe(true);

    step.controls.duration.setValue(15);
    expect(step.controls.duration.valid).toBe(true);
  });

  it('should reject invalid preparation durations', () => {

    component.addStep();

    const step = component.stepsForm.at(0);

    step.controls.preparationType.setValue('BAKING');

    for (const duration of [0, -5, 2.5]) {

      step.controls.duration.setValue(duration);

      expect(step.controls.duration.invalid).toBe(true);
    }
  });

  it('should add multiple images to a preparation step', () => {

    component.addStep();

    const step = component.stepsForm.at(0);

    const first = createAdditionalImage('first.png');
    const second = createAdditionalImage('second.png');

    component.onStepImagesSelected(
      step,
      {
        target: {
          files: [first, second],
          value: ''
        }
      } as unknown as Event
    );

    expect(step.controls.images.value.length).toBe(2);

    expect(step.controls.images.value[0].file).toBe(first);
    expect(step.controls.images.value[1].file).toBe(second);

    expect(step.controls.imageError.value).toBe('');
  });

  it('should reject an unsupported step image format', () => {

    component.addStep();

    const step = component.stepsForm.at(0);

    const invalidImage = new File(
      ['text content'], 'invalid.txt', { type: 'text/plain' }
    );

    component.onStepImagesSelected(
      step,
      {
        target: {
          files: [invalidImage],
          value: ''
        }
      } as unknown as Event
    );

    expect(step.controls.images.value.length).toBe(0);

    expect(step.controls.imageError.value)
      .toContain('JPG ili PNG');
  });

  it('should reject an oversized step image', () => {

    component.addStep();

    const step = component.stepsForm.at(0);

    const image = new File(
      [new Uint8Array(5 * 1024 * 1024 + 1)],
      'large.png',
      { type: 'image/png' }
    );

    component.onStepImagesSelected(
      step,
      {
        target: {
          files: [image],
          value: ''
        }
      } as unknown as Event
    );

    expect(step.controls.images.value.length).toBe(0);
    expect(step.controls.imageError.value).toContain('5 MB');
  });

  it('should remove a step image and release its preview URL', () => {

    component.addStep();

    const step = component.stepsForm.at(0);

    component.onStepImagesSelected(
      step,
      {
        target: {
          files: [createAdditionalImage()],
          value: ''
        }
      } as unknown as Event
    );

    component.removeStepImage(step, 0);

    expect(step.controls.images.value.length).toBe(0);

    expect(URL.revokeObjectURL)
      .toHaveBeenCalledWith('blob:test-image');
  });

  it('should preserve step images when changing the step order', () => {

    component.addStep();
    component.addStep();

    const first = component.stepsForm.at(0);

    const image = createAdditionalImage('step.png');

    component.onStepImagesSelected(
      first,
      {
        target: {
          files: [image],
          value: ''
        }
      } as unknown as Event
    );

    component.moveStep(0, 1);

    expect(
      component.stepsForm.at(1).controls.images.value[0].file
    ).toBe(image);

    expect(
      component.stepsForm.at(0).controls.images.value.length
    ).toBe(0);
  });

  it('should not submit a recipe with invalid preparation steps', () => {

    fillValidForm();

    component.addStep();

    component.saveRecipe();

    expect(recipeServiceMock.createRecipe)
      .not.toHaveBeenCalled();

    expect(component.error())
      .toBe('Proveri unete korake pripreme.');
  });

  it('should submit a recipe with preparation steps', () => {

    fillValidForm();

    component.addStep();

    const step = component.stepsForm.at(0);

    step.controls.title.setValue('Bake pizza');
    step.controls.description.setValue('Bake for 25 minutes');
    step.controls.preparationType.setValue('BAKING');
    step.controls.duration.setValue(25);

    component.saveRecipe();

    expect(recipeServiceMock.createRecipe)
      .toHaveBeenCalledWith(
        expect.objectContaining({
          steps: [
            {
              title: 'Bake pizza',
              description: 'Bake for 25 minutes',
              preparationType: 'BAKING',
              duration: 25,
              images: []
            }
          ]
        }),
        expect.any(File),
        [],
        null
      );

    expect(routerMock.navigate)
      .toHaveBeenCalledWith(['/profile']);
  });

});
