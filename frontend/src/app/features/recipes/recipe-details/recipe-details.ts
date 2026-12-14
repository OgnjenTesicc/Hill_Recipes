import { Component, DestroyRef, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { catchError, EMPTY, of, switchMap } from 'rxjs';

import { RecipeService } from '../../../core/services/recipe';
import { RecipeDetailsResponse } from '../../../shared/models/recipe';

@Component({
  // eslint-disable-next-line @angular-eslint/prefer-standalone
  standalone: false,
  selector: 'app-recipe-details',
  templateUrl: './recipe-details.html',
  styleUrl: './recipe-details.css',
})
export class RecipeDetails {

  private recipeService = inject(RecipeService);
  private route = inject(ActivatedRoute);
  private destroyRef = inject(DestroyRef);

  readonly recipe = signal<RecipeDetailsResponse | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly imageUrl = signal<string | null>(null);

  constructor() {

    this.destroyRef.onDestroy(() => {
      this.clearImage();
    });

    this.route.paramMap.pipe(
      switchMap(params => {

        this.loading.set(true);
        this.error.set('');
        this.recipe.set(null);
        this.clearImage();

        const id = Number(params.get('id'));

        if (!Number.isSafeInteger(id) || id <= 0) {
          this.error.set('Recept nije pronađen.');
          this.loading.set(false);

          return EMPTY;
        }

        return this.recipeService.getRecipeById(id).pipe(

          catchError((error: HttpErrorResponse) => {

            this.error.set(
              error.status === 404
                ? 'Recept nije pronađen.'
                : 'Došlo je do greške pri učitavanju recepta.'
            );

            this.loading.set(false);

            return EMPTY;
          }),

          switchMap(recipe => {

            this.recipe.set(recipe);
            this.loading.set(false);

            if (!recipe.mainImageUrl) {
              return of(null);
            }

            return this.recipeService.getRecipeImage(recipe.id)
              .pipe(catchError(() => of(null)));
          })
        );
      }),

      takeUntilDestroyed()
    ).subscribe(image => {

      if (image) {
        this.imageUrl.set(URL.createObjectURL(image));
      }
    });
  }

  private clearImage(): void {

    const url = this.imageUrl();

    if (url) {
      URL.revokeObjectURL(url);
    }

    this.imageUrl.set(null);
  }
}