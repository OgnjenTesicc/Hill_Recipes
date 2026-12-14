import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';

import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';

import { RecipeService } from './recipe';
import { API_URL } from '../api';

import {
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
    createdAt: '2026-12-14T12:00:00'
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

});