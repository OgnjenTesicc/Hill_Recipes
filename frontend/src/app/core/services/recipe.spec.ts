
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';

import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';

import { RecipeService } from './recipe';
import { API_URL } from '../api';

import {
  AvailableRecipeIngredient,
  CreateRecipeRequest,
  RecipeResponse,
  RecipeType,
  RecipeTypeKind,
  RecipePageResponse,
  RecipeDetailsResponse
} from '../../shared/models/recipe';

describe('RecipeService', () => {

  let service: RecipeService;
  let httpMock: HttpTestingController;

  const recipeRequest: CreateRecipeRequest = {
    name: 'Palacinke',
    mealTypeId: 1,
    dishTypeId: 2,
    dietTypeId: 3,
    servings: 4,
    preparationTime: 30
  };

  const recipeResponse: RecipeResponse = {
    id: 1,
    ...recipeRequest,
    authorUsername: 'marko',
    mainImageUrl: '/api/recipes/1/image',
    authorRegion: 'Srbija, Vojvodina',
    createdAt: '2026-12-08T12:00:00'
  };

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
      name: 'Nutella',
      categoryId: 2,
      categoryName: 'Spreads',
      unit: 'g',
      type: 'BRANDED',
      textColor: '#8b4513',
      allergens: [
        {
          id: 2,
          name: 'Milk',
          description: null
        }
      ]
    }
  ];

  beforeEach(() => {

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(RecipeService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should update a recipe with retained media and new files', () => {

    const image = new File(['image'], 'replacement.png', { type: 'image/png' });

    service.updateRecipe(1, {
      ...recipeRequest,
      retainedAdditionalImageIndexes: [2, 0],
      retainUploadedVideo: true,
      steps: [{
        id: 20,
        title: 'Preparation',
        description: 'Mix ingredients',
        preparationType: 'NO_HEAT',
        duration: null,
        images: [image],
        retainedImageIndexes: [1]
      }]
    }, null).subscribe(response => {
      expect(response).toEqual(recipeResponse);
    });

    const request = httpMock.expectOne(`${API_URL}/recipes/1`);
    expect(request.request.method).toBe('PUT');

    const body = request.request.body as FormData;

    expect(body.get('name')).toBe(recipeRequest.name);
    expect(body.has('image')).toBe(false);
    expect(body.get('retainedAdditionalImageIndexes[0]')).toBe('2');
    expect(body.get('retainedAdditionalImageIndexes[1]')).toBe('0');
    expect(body.get('retainUploadedVideo')).toBe('true');
    expect(body.get('steps[0].id')).toBe('20');
    expect(body.get('steps[0].retainedImageIndexes[0]')).toBe('1');
    expect((body.get('steps[0].images') as File).name)
      .toBe('replacement.png');

    request.flush(recipeResponse);
  });

  it('should delete a recipe', () => {

    service.deleteRecipe(1).subscribe();

    const request = httpMock.expectOne(`${API_URL}/recipes/1`);
    expect(request.request.method).toBe('DELETE');

    request.flush(null, {
      status: 204,
      statusText: 'No Content'
    });
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should retrieve all recipes', () => {

    service.getAll().subscribe(recipes => {
      expect(recipes.length).toBe(2);
    });
  });

  it('should retrieve a recipe by id', () => {

    service.getById(1).subscribe(recipe => {
      expect(recipe?.id).toBe(1);
      expect(recipe?.title).toBe('Pasta Carbonara');
    });
  });

  it('should return undefined for a non-existing recipe', () => {

    service.getById(999).subscribe(recipe => {
      expect(recipe).toBeUndefined();
    });
  });

  const kinds: RecipeTypeKind[] = ['MEAL', 'DISH', 'DIET'];

  kinds.forEach(kind => {

    it(`should retrieve recipe types of kind ${kind}`, () => {

      const types: RecipeType[] = [
        {
          id: 1,
          kind: kind,
          name: 'Test type'
        }
      ];

      service.getRecipeTypes(kind).subscribe(response => {
        expect(response).toEqual(types);
      });

      const request = httpMock.expectOne(
        `${API_URL}/lists/recipe-types?kind=${kind}`
      );

      expect(request.request.method).toBe('GET');

      request.flush(types);
    });
  });

  it('should retrieve available ingredients from the server', () => {

    service.getAvailableIngredients().subscribe(response => {

      expect(response).toEqual(availableIngredients);
      expect(response.length).toBe(2);
      expect(response[0].allergens[0].name).toBe('Gluten');
      expect(response[1].textColor).toBe('#8b4513');
    });

    const request = httpMock.expectOne(
      `${API_URL}/recipes/ingredients`
    );

    expect(request.request.method).toBe('GET');

    request.flush(availableIngredients);
  });

  it('should return an error when loading ingredients fails', () => {

    service.getAvailableIngredients().subscribe({
      next: () => {
        throw new Error('Expected an error');
      },
      error: error => {
        expect(error.status).toBe(500);
      }
    });

    const request = httpMock.expectOne(
      `${API_URL}/recipes/ingredients`
    );

    request.flush('Internal server error', {
      status: 500,
      statusText: 'Internal Server Error'
    });
  });

  it('should create a recipe using multipart form data', () => {

    const image = new File(
      ['image content'],
      'recipe.png',
      { type: 'image/png' }
    );

    service.createRecipe(recipeRequest, image)
      .subscribe(response => {
        expect(response).toEqual(recipeResponse);
      });

    const request = httpMock.expectOne(
      `${API_URL}/recipes`
    );

    expect(request.request.method).toBe('POST');

    const body = request.request.body as FormData;

    expect(body.get('name')).toBe('Palacinke');
    expect(body.get('mealTypeId')).toBe('1');
    expect(body.get('dishTypeId')).toBe('2');
    expect(body.get('dietTypeId')).toBe('3');
    expect(body.get('servings')).toBe('4');
    expect(body.get('preparationTime')).toBe('30');
    expect(body.get('image')).toEqual(image);

    request.flush(recipeResponse, {
      status: 201,
      statusText: 'Created'
    });
  });

  it('should include selected ingredients in multipart form data', () => {

    const image = new File(
      ['image content'],
      'recipe.png',
      { type: 'image/png' }
    );

    const requestWithIngredients: CreateRecipeRequest = {
      ...recipeRequest,
      ingredients: [
        {
          ingredientId: 1,
          quantity: 500
        },
        {
          ingredientId: 2,
          quantity: 200.5
        }
      ]
    };

    service.createRecipe(requestWithIngredients, image)
      .subscribe(response => {
        expect(response).toEqual(recipeResponse);
      });

    const request = httpMock.expectOne(
      `${API_URL}/recipes`
    );

    expect(request.request.method).toBe('POST');

    const body = request.request.body as FormData;

    expect(body.get('ingredients[0].ingredientId')).toBe('1');
    expect(body.get('ingredients[0].quantity')).toBe('500');

    expect(body.get('ingredients[1].ingredientId')).toBe('2');
    expect(body.get('ingredients[1].quantity')).toBe('200.5');

    expect(body.get('image')).toEqual(image);

    request.flush(recipeResponse, {
      status: 201,
      statusText: 'Created'
    });
  });

  it('should omit quantity when an ingredient has no quantity', () => {

    const image = new File(
      ['image content'],
      'recipe.png',
      { type: 'image/png' }
    );

    const requestWithIngredients: CreateRecipeRequest = {
      ...recipeRequest,
      ingredients: [
        {
          ingredientId: 1,
          quantity: null
        }
      ]
    };

    service.createRecipe(requestWithIngredients, image)
      .subscribe(response => {
        expect(response).toEqual(recipeResponse);
      });

    const request = httpMock.expectOne(
      `${API_URL}/recipes`
    );

    const body = request.request.body as FormData;

    expect(body.get('ingredients[0].ingredientId')).toBe('1');
    expect(body.has('ingredients[0].quantity')).toBe(false);

    request.flush(recipeResponse, {
      status: 201,
      statusText: 'Created'
    });
  });

  it('should not send allergens or ingredient metadata', () => {

    const image = new File(
      ['image content'],
      'recipe.png',
      { type: 'image/png' }
    );

    const requestWithIngredients: CreateRecipeRequest = {
      ...recipeRequest,
      ingredients: [
        {
          ingredientId: 1,
          quantity: 500
        }
      ]
    };

    service.createRecipe(requestWithIngredients, image)
      .subscribe(response => {
        expect(response).toEqual(recipeResponse);
      });

    const request = httpMock.expectOne(
      `${API_URL}/recipes`
    );

    const body = request.request.body as FormData;

    const keys = Array.from(body.keys());

    expect(keys.filter(key =>
      key.startsWith('ingredients')
    )).toEqual([
      'ingredients[0].ingredientId',
      'ingredients[0].quantity'
    ]);

    expect(body.has('allergens')).toBe(false);

    request.flush(recipeResponse, {
      status: 201,
      statusText: 'Created'
    });
  });

  it('should return an error when recipe creation fails', () => {

    const image = new File(
      ['image content'],
      'recipe.png',
      { type: 'image/png' }
    );

    service.createRecipe(recipeRequest, image).subscribe({
      next: () => {
        throw new Error('Expected an error');
      },
      error: error => {
        expect(error.status).toBe(400);
      }
    });

    const request = httpMock.expectOne(
      `${API_URL}/recipes`
    );

    request.flush('Naziv recepta je obavezan.', {
      status: 400,
      statusText: 'Bad Request'
    });
  });

  it('should retrieve a paginated list of author recipes', () => {

    const page: RecipePageResponse = {
      content: [recipeResponse],
      page: 0,
      size: 6,
      totalElements: 1,
      totalPages: 1,
      last: true
    };

    service.getRecipesByAuthor('marko', 0, 6)
      .subscribe(response => {
        expect(response).toEqual(page);
      });

    const request = httpMock.expectOne(
      `${API_URL}/recipes/author/marko?page=0&size=6`
    );

    expect(request.request.method).toBe('GET');

    request.flush(page);
  });

  it('should request the specified recipe page', () => {

    service.getRecipesByAuthor('marko', 1, 6)
      .subscribe(response => {
        expect(response.page).toBe(1);
      });

    const request = httpMock.expectOne(
      `${API_URL}/recipes/author/marko?page=1&size=6`
    );

    expect(request.request.method).toBe('GET');

    request.flush({
      content: [],
      page: 1,
      size: 6,
      totalElements: 6,
      totalPages: 1,
      last: true
    });
  });

  it('should retrieve the main recipe image as a blob', () => {

    const image = new Blob(
      ['image content'],
      { type: 'image/png' }
    );

    service.getRecipeImage(1).subscribe(response => {
      expect(response).toEqual(image);
    });

    const request = httpMock.expectOne(
      `${API_URL}/recipes/1/image`
    );

    expect(request.request.method).toBe('GET');
    expect(request.request.responseType).toBe('blob');

    request.flush(image);
  });

  it('should retrieve recipe details from the server', () => {

    const details: RecipeDetailsResponse = {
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
      originCountry: null,
      originRegion: null,
      originCity: null,
      story: null,
      additionalImageUrls: [],
      videoUrl: null,
      uploadedVideoUrl: null,
      ingredients: [],
      allergens: []
    };

    service.getRecipeById(1).subscribe(response => {
      expect(response).toEqual(details);
    });

    const request = httpMock.expectOne(
      `${API_URL}/recipes/1`
    );

    expect(request.request.method).toBe('GET');

    request.flush(details);
  });

  it('should retrieve recipe details with ingredients and allergens', () => {

    const details: RecipeDetailsResponse = {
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
      originCountry: null,
      originRegion: null,
      originCity: null,
      story: null,
      additionalImageUrls: [],
      videoUrl: null,
      uploadedVideoUrl: null,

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
          name: 'Nutella',
          quantity: null,
          unit: 'g',
          type: 'BRANDED',
          textColor: '#8b4513'
        }
      ],

      allergens: [
        {
          id: 1,
          name: 'Gluten',
          description: null
        },
        {
          id: 2,
          name: 'Milk',
          description: null
        }
      ]
    };

    service.getRecipeById(1).subscribe(response => {

      expect(response).toEqual(details);

      expect(response.ingredients.length).toBe(2);
      expect(response.ingredients[0].quantity).toBe(500);
      expect(response.ingredients[1].quantity).toBeNull();
      expect(response.ingredients[1].textColor).toBe('#8b4513');

      expect(response.allergens.length).toBe(2);
    });

    const request = httpMock.expectOne(
      `${API_URL}/recipes/1`
    );

    expect(request.request.method).toBe('GET');

    request.flush(details);
  });

  it('should return 404 when the recipe does not exist', () => {

    service.getRecipeById(999).subscribe({
      next: () => {
        throw new Error('Expected an error');
      },
      error: error => {
        expect(error.status).toBe(404);
      }
    });

    const request = httpMock.expectOne(
      `${API_URL}/recipes/999`
    );

    expect(request.request.method).toBe('GET');

    request.flush('Recept nije pronađen.', {
      status: 404,
      statusText: 'Not Found'
    });
  });


  // Recipe media, origin and story tests

  it('should include additional images in multipart form data', () => {

    const image = new File(
      ['main image'],
      'main.png',
      { type: 'image/png' }
    );

    const firstImage = new File(
      ['first image'],
      'first.png',
      { type: 'image/png' }
    );

    const secondImage = new File(
      ['second image'],
      'second.jpg',
      { type: 'image/jpeg' }
    );

    service.createRecipe(
      recipeRequest,
      image,
      [firstImage, secondImage]
    ).subscribe(response => {
      expect(response).toEqual(recipeResponse);
    });

    const request = httpMock.expectOne(
      `${API_URL}/recipes`
    );

    expect(request.request.method).toBe('POST');

    const body = request.request.body as FormData;

    expect(body.get('image')).toEqual(image);

    expect(body.getAll('additionalImages'))
      .toEqual([firstImage, secondImage]);

    request.flush(recipeResponse);
  });

  it('should include an uploaded video in multipart form data', () => {

    const image = new File(
      ['main image'],
      'main.png',
      { type: 'image/png' }
    );

    const video = new File(
      ['video content'],
      'recipe.mp4',
      { type: 'video/mp4' }
    );

    service.createRecipe(
      recipeRequest,
      image,
      [],
      video
    ).subscribe(response => {
      expect(response).toEqual(recipeResponse);
    });

    const request = httpMock.expectOne(
      `${API_URL}/recipes`
    );

    const body = request.request.body as FormData;

    expect(body.get('video')).toEqual(video);
    expect(body.has('videoUrl')).toBe(false);

    request.flush(recipeResponse);
  });

  it('should include an external video link', () => {

    const image = new File(
      ['main image'],
      'main.png',
      { type: 'image/png' }
    );

    const requestWithVideo: CreateRecipeRequest = {
      ...recipeRequest,
      videoUrl: 'https://example.com/video.mp4'
    };

    service.createRecipe(
      requestWithVideo,
      image
    ).subscribe();

    const request = httpMock.expectOne(
      `${API_URL}/recipes`
    );

    const body = request.request.body as FormData;

    expect(body.get('videoUrl'))
      .toBe('https://example.com/video.mp4');

    expect(body.has('video')).toBe(false);

    request.flush(recipeResponse);
  });

  it('should include recipe origin and story', () => {

    const image = new File(
      ['main image'],
      'main.png',
      { type: 'image/png' }
    );

    const requestWithOrigin: CreateRecipeRequest = {
      ...recipeRequest,
      originCountry: 'Italy',
      originRegion: 'Campania',
      originCity: 'Naples',
      story: 'Traditional Neapolitan recipe.'
    };

    service.createRecipe(
      requestWithOrigin,
      image
    ).subscribe();

    const request = httpMock.expectOne(
      `${API_URL}/recipes`
    );

    const body = request.request.body as FormData;

    expect(body.get('originCountry')).toBe('Italy');
    expect(body.get('originRegion')).toBe('Campania');
    expect(body.get('originCity')).toBe('Naples');

    expect(body.get('story'))
      .toBe('Traditional Neapolitan recipe.');

    request.flush(recipeResponse);
  });

  it('should omit optional media and text fields when missing', () => {

    const image = new File(
      ['main image'],
      'main.png',
      { type: 'image/png' }
    );

    service.createRecipe(
      recipeRequest,
      image
    ).subscribe();

    const request = httpMock.expectOne(
      `${API_URL}/recipes`
    );

    const body = request.request.body as FormData;

    expect(body.has('additionalImages')).toBe(false);
    expect(body.has('video')).toBe(false);
    expect(body.has('videoUrl')).toBe(false);
    expect(body.has('originCountry')).toBe(false);
    expect(body.has('originRegion')).toBe(false);
    expect(body.has('originCity')).toBe(false);
    expect(body.has('story')).toBe(false);

    request.flush(recipeResponse);
  });

  it('should omit blank optional text fields', () => {

    const image = new File(
      ['main image'],
      'main.png',
      { type: 'image/png' }
    );

    const requestWithBlankFields: CreateRecipeRequest = {
      ...recipeRequest,
      originCountry: '   ',
      originRegion: '',
      originCity: '   ',
      story: '',
      videoUrl: '   '
    };

    service.createRecipe(
      requestWithBlankFields,
      image
    ).subscribe();

    const request = httpMock.expectOne(
      `${API_URL}/recipes`
    );

    const body = request.request.body as FormData;

    expect(body.has('originCountry')).toBe(false);
    expect(body.has('originRegion')).toBe(false);
    expect(body.has('originCity')).toBe(false);
    expect(body.has('story')).toBe(false);
    expect(body.has('videoUrl')).toBe(false);

    request.flush(recipeResponse);
  });

  it('should trim optional text fields before sending them', () => {

    const image = new File(
      ['main image'],
      'main.png',
      { type: 'image/png' }
    );

    const requestWithWhitespace: CreateRecipeRequest = {
      ...recipeRequest,
      originCountry: '  Italy  ',
      originRegion: '  Campania  ',
      originCity: '  Naples  ',
      story: '  Traditional recipe.  ',
      videoUrl: '  https://example.com/video.mp4  '
    };

    service.createRecipe(
      requestWithWhitespace,
      image
    ).subscribe();

    const request = httpMock.expectOne(
      `${API_URL}/recipes`
    );

    const body = request.request.body as FormData;

    expect(body.get('originCountry')).toBe('Italy');
    expect(body.get('originRegion')).toBe('Campania');
    expect(body.get('originCity')).toBe('Naples');
    expect(body.get('story')).toBe('Traditional recipe.');

    expect(body.get('videoUrl'))
      .toBe('https://example.com/video.mp4');

    request.flush(recipeResponse);
  });

  it('should retrieve an additional recipe image as a blob', () => {

    const image = new Blob(
      ['additional image'],
      { type: 'image/png' }
    );

    service.getAdditionalImage(1, 0)
      .subscribe(response => {
        expect(response).toEqual(image);
      });

    const request = httpMock.expectOne(
      `${API_URL}/recipes/1/images/0`
    );

    expect(request.request.method).toBe('GET');
    expect(request.request.responseType).toBe('blob');

    request.flush(image);
  });

  it('should request the specified additional image index', () => {

    const image = new Blob(
      ['third image'],
      { type: 'image/jpeg' }
    );

    service.getAdditionalImage(5, 2)
      .subscribe(response => {
        expect(response).toEqual(image);
      });

    const request = httpMock.expectOne(
      `${API_URL}/recipes/5/images/2`
    );

    expect(request.request.method).toBe('GET');
    expect(request.request.responseType).toBe('blob');

    request.flush(image);
  });

  it('should return 404 when an additional image is missing', () => {

    service.getAdditionalImage(1, 99).subscribe({
      next: () => {
        throw new Error('Expected an error');
      },
      error: error => {
        expect(error.status).toBe(404);
      }
    });

    const request = httpMock.expectOne(
      `${API_URL}/recipes/1/images/99`
    );

    request.flush(
      new Blob(
        ['Fotografija nije pronađena.'],
        { type: 'text/plain' }
      ),
      {
        status: 404,
        statusText: 'Not Found'
      }
    );
  });

  it('should retrieve an uploaded recipe video as a blob', () => {

    const video = new Blob(
      ['video content'],
      { type: 'video/mp4' }
    );

    service.getRecipeVideo(1).subscribe(response => {

      expect(response).toEqual(video);
      expect(response.type).toBe('video/mp4');
    });

    const request = httpMock.expectOne(
      `${API_URL}/recipes/1/video`
    );

    expect(request.request.method).toBe('GET');
    expect(request.request.responseType).toBe('blob');

    request.flush(video);
  });

  it('should return 404 when a recipe video is missing', () => {

    service.getRecipeVideo(1).subscribe({
      next: () => {
        throw new Error('Expected an error');
      },
      error: error => {
        expect(error.status).toBe(404);
      }
    });

    const request = httpMock.expectOne(
      `${API_URL}/recipes/1/video`
    );

    request.flush(
      new Blob(
        ['Video nije pronađen.'],
        { type: 'text/plain' }
      ),
      {
        status: 404,
        statusText: 'Not Found'
      }
    );
  });

  it('should retrieve recipe details with media, origin and story', () => {

    const details: RecipeDetailsResponse = {
      id: 1,
      name: 'Pizza',
      authorUsername: 'marko',
      mealType: 'Lunch',
      dishType: 'Pizza',
      dietType: 'Vegetarian',
      servings: 4,
      preparationTime: 30,
      mainImageUrl: '/api/recipes/1/image',
      authorRegion: 'Vojvodina',
      createdAt: '2026-12-15T12:00:00',
      ingredients: [],
      allergens: [],
      originCountry: 'Italy',
      originRegion: 'Campania',
      originCity: 'Naples',
      story: 'Traditional Neapolitan recipe.',
      additionalImageUrls: [
        '/api/recipes/1/images/0',
        '/api/recipes/1/images/1'
      ],
      videoUrl: null,
      uploadedVideoUrl: '/api/recipes/1/video'
    };

    service.getRecipeById(1).subscribe(response => {

      expect(response).toEqual(details);

      expect(response.originCountry).toBe('Italy');
      expect(response.originRegion).toBe('Campania');
      expect(response.originCity).toBe('Naples');

      expect(response.story)
        .toBe('Traditional Neapolitan recipe.');

      expect(response.additionalImageUrls.length).toBe(2);

      expect(response.uploadedVideoUrl)
        .toBe('/api/recipes/1/video');

      expect(response.videoUrl).toBeNull();
    });

    const request = httpMock.expectOne(
      `${API_URL}/recipes/1`
    );

    expect(request.request.method).toBe('GET');

    request.flush(details);
  });

  it('should return HTTP 413 when the upload is too large', () => {

    const image = new File(
      ['main image'],
      'main.png',
      { type: 'image/png' }
    );

    service.createRecipe(recipeRequest, image).subscribe({
      next: () => {
        throw new Error('Expected an error');
      },
      error: error => {
        expect(error.status).toBe(413);
      }
    });

    const request = httpMock.expectOne(
      `${API_URL}/recipes`
    );

    request.flush(
      'Uploaded file or request exceeds the allowed size',
      {
        status: 413,
        statusText: 'Payload Too Large'
      }
    );
  });


  it('should include ordered preparation steps in multipart form data', () => {

    const image = new File(
      ['main image'], 'recipe.png', { type: 'image/png' }
    );

    const firstImage = new File(
      ['first image'], 'first.png', { type: 'image/png' }
    );

    const secondImage = new File(
      ['second image'], 'second.png', { type: 'image/png' }
    );

    const requestWithSteps: CreateRecipeRequest = {
      ...recipeRequest,
      steps: [
        {
          title: 'Prepare dough',
          description: 'Mix ingredients',
          preparationType: 'NO_HEAT',
          duration: null,
          images: [firstImage, secondImage]
        },
        {
          title: 'Bake dough',
          description: 'Bake for 25 minutes',
          preparationType: 'BAKING',
          duration: 25,
          images: []
        }
      ]
    };

    service.createRecipe(requestWithSteps, image)
      .subscribe(response => {
        expect(response).toEqual(recipeResponse);
      });

    const request = httpMock.expectOne(`${API_URL}/recipes`);

    expect(request.request.method).toBe('POST');

    const body = request.request.body as FormData;

    expect(body.get('steps[0].title')).toBe('Prepare dough');
    expect(body.get('steps[0].description')).toBe('Mix ingredients');
    expect(body.get('steps[0].preparationType')).toBe('NO_HEAT');
    expect(body.has('steps[0].duration')).toBe(false);

    expect(body.getAll('steps[0].images'))
      .toEqual([firstImage, secondImage]);

    expect(body.get('steps[1].title')).toBe('Bake dough');
    expect(body.get('steps[1].preparationType')).toBe('BAKING');
    expect(body.get('steps[1].duration')).toBe('25');

    request.flush(recipeResponse, {
      status: 201,
      statusText: 'Created'
    });
  });

  it('should create a recipe without preparation steps', () => {

    const image = new File(
      ['image content'], 'recipe.png', { type: 'image/png' }
    );

    service.createRecipe(recipeRequest, image)
      .subscribe(response => {
        expect(response).toEqual(recipeResponse);
      });

    const request = httpMock.expectOne(`${API_URL}/recipes`);

    const body = request.request.body as FormData;

    const stepFields = Array.from(body.keys())
      .filter(key => key.startsWith('steps'));

    expect(stepFields.length).toBe(0);

    request.flush(recipeResponse);
  });

  it('should retrieve a preparation step image', () => {

    const image = new Blob(
      ['step image'], { type: 'image/png' }
    );

    service.getStepImage(1, 2, 0)
      .subscribe(response => {
        expect(response).toEqual(image);
      });

    const request = httpMock.expectOne(
      `${API_URL}/recipes/1/steps/2/images/0`
    );

    expect(request.request.method).toBe('GET');
    expect(request.request.responseType).toBe('blob');

    request.flush(image);
  });

});
