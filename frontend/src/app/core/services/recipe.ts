
import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';

import { API_URL } from '../api';

import {
  Recipe,
  RecipeType,
  RecipeTypeKind,
  CreateRecipeRequest,
  RecipeResponse,
  RecipePageResponse,
  RecipeDetailsResponse,
  AvailableRecipeIngredient
} from '../../shared/models/recipe';

@Service()
export class RecipeService {

  private http = inject(HttpClient);

  private recipes: Recipe[] = [
    {
      id: 1,
      title: 'Pasta Carbonara',
      description: 'Traditional Italian pasta with eggs, cheese and bacon.',
      preparationTime: 25,
      servings: 2,
      difficulty: 'EASY',
      authorId: 1
    },
    {
      id: 2,
      title: 'Chicken Salad',
      description: 'Fresh salad with grilled chicken and vegetables.',
      preparationTime: 30,
      servings: 3,
      difficulty: 'MEDIUM',
      authorId: 1
    }
  ];

  getAll(): Observable<Recipe[]> {
    return of(this.recipes);
  }

  getById(id: number): Observable<Recipe | undefined> {
    return of(this.recipes.find(recipe => recipe.id === id));
  }

  getRecipeTypes(kind: RecipeTypeKind): Observable<RecipeType[]> {
    return this.http.get<RecipeType[]>(
      `${API_URL}/lists/recipe-types`,
      { params: { kind } }
    );
  }

  getAvailableIngredients(): Observable<AvailableRecipeIngredient[]> {

    return this.http.get<AvailableRecipeIngredient[]>(
      `${API_URL}/recipes/ingredients`
    );
  }

  createRecipe(
    request: CreateRecipeRequest,
    image: File
  ): Observable<RecipeResponse> {

    const formData = new FormData();

    formData.append('name', request.name);
    formData.append('mealTypeId', String(request.mealTypeId));
    formData.append('dishTypeId', String(request.dishTypeId));
    formData.append('dietTypeId', String(request.dietTypeId));
    formData.append('servings', String(request.servings));
    formData.append('preparationTime', String(request.preparationTime));
    formData.append('image', image);

    (request.ingredients ?? []).forEach((ingredient, index) => {

      formData.append(
        `ingredients[${index}].ingredientId`,
        String(ingredient.ingredientId)
      );

      if (ingredient.quantity !== null) {

        formData.append(
          `ingredients[${index}].quantity`,
          String(ingredient.quantity)
        );
      }
    });

    return this.http.post<RecipeResponse>(
      `${API_URL}/recipes`,
      formData
    );
  }

  getRecipesByAuthor(
    username: string,
    page = 0,
    size = 6
  ): Observable<RecipePageResponse> {

    return this.http.get<RecipePageResponse>(
      `${API_URL}/recipes/author/${encodeURIComponent(username)}`,
      {
        params: { page, size }
      }
    );
  }

  getRecipeById(id: number): Observable<RecipeDetailsResponse> {

    return this.http.get<RecipeDetailsResponse>(
      `${API_URL}/recipes/${id}`
    );
  }

  getRecipeImage(id: number): Observable<Blob> {

    return this.http.get(
      `${API_URL}/recipes/${id}/image`,
      { responseType: 'blob' }
    );
  }
}
