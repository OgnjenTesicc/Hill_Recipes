import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';

import { API_URL } from '../api';

import {
  Recipe,
  RecipeType,
  RecipeTypeKind,
  CreateRecipeRequest,
  UpdateRecipeRequest,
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
    image: File,
    additionalImages: File[] = [],
    video: File | null = null
  ): Observable<RecipeResponse> {

    const formData = this.buildRecipeFormData(
      request, image, additionalImages, video
    );

    return this.http.post<RecipeResponse>(
      `${API_URL}/recipes`,
      formData
    );
  }

  updateRecipe(
    id: number,
    request: UpdateRecipeRequest,
    image: File | null,
    additionalImages: File[] = [],
    video: File | null = null
  ): Observable<RecipeResponse> {

    const formData = this.buildRecipeFormData(
      request, image, additionalImages, video
    );

    request.retainedAdditionalImageIndexes.forEach(
      (imageIndex, index) => {

        formData.append(
          `retainedAdditionalImageIndexes[${index}]`,
          String(imageIndex)
        );
      }
    );

    formData.append(
      'retainUploadedVideo',
      String(request.retainUploadedVideo)
    );

    (request.steps ?? []).forEach((step, index) => {

      if (step.id !== undefined) {

        formData.append(
          `steps[${index}].id`,
          String(step.id)
        );
      }

      step.retainedImageIndexes.forEach(
        (imageIndex, retainedIndex) => {

          formData.append(
            `steps[${index}].retainedImageIndexes[${retainedIndex}]`,
            String(imageIndex)
          );
        }
      );
    });

    return this.http.put<RecipeResponse>(
      `${API_URL}/recipes/${id}`,
      formData
    );
  }

  deleteRecipe(id: number): Observable<void> {

    return this.http.delete<void>(
      `${API_URL}/recipes/${id}`
    );
  }

  private buildRecipeFormData(
    request: CreateRecipeRequest,
    image: File | null,
    additionalImages: File[],
    video: File | null
  ): FormData {

    const formData = new FormData();

    formData.append('name', request.name);
    formData.append('mealTypeId', String(request.mealTypeId));
    formData.append('dishTypeId', String(request.dishTypeId));
    formData.append('dietTypeId', String(request.dietTypeId));
    formData.append('servings', String(request.servings));
    formData.append('preparationTime', String(request.preparationTime));
    if (image !== null) {
      formData.append('image', image);
    }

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

    (request.steps ?? []).forEach((step, index) => {

      formData.append(
        `steps[${index}].title`,
        step.title
      );

      formData.append(
        `steps[${index}].description`,
        step.description
      );

      formData.append(
        `steps[${index}].preparationType`,
        step.preparationType
      );

      if (step.duration !== null) {

        formData.append(
          `steps[${index}].duration`,
          String(step.duration)
        );
      }

      step.images.forEach(image => {

        formData.append(
          `steps[${index}].images`,
          image
        );
      });
    });

    this.appendOptionalField(
      formData, 'originCountry', request.originCountry
    );

    this.appendOptionalField(
      formData, 'originRegion', request.originRegion
    );

    this.appendOptionalField(
      formData, 'originCity', request.originCity
    );

    this.appendOptionalField(
      formData, 'story', request.story
    );

    this.appendOptionalField(
      formData, 'videoUrl', request.videoUrl
    );

    additionalImages.forEach(additionalImage => {

      formData.append(
        'additionalImages',
        additionalImage
      );
    });

    if (video !== null) {

      formData.append('video', video);
    }

    return formData;
  }

  private appendOptionalField(
    formData: FormData,
    name: string,
    value?: string
  ): void {

    if (value && value.trim()) {

      formData.append(name, value.trim());
    }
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

  getAdditionalImage(
    id: number,
    index: number
  ): Observable<Blob> {

    return this.http.get(
      `${API_URL}/recipes/${id}/images/${index}`,
      { responseType: 'blob' }
    );
  }

  getRecipeVideo(id: number): Observable<Blob> {

    return this.http.get(
      `${API_URL}/recipes/${id}/video`,
      { responseType: 'blob' }
    );
  }

  getStepImage(
    id: number,
    stepOrder: number,
    imageIndex: number
  ): Observable<Blob> {

    return this.http.get(
      `${API_URL}/recipes/${id}/steps/${stepOrder}/images/${imageIndex}`,
      { responseType: 'blob' }
    );
  }
}
