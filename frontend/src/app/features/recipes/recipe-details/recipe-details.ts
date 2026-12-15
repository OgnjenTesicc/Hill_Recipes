
import {
  Component,
  DestroyRef,
  computed,
  inject,
  signal
} from '@angular/core';

import { ActivatedRoute } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
  catchError,
  EMPTY,
  merge,
  of,
  switchMap,
  tap
} from 'rxjs';

import { RecipeService } from '../../../core/services/recipe';
import { RecipeDetailsResponse } from '../../../shared/models/recipe';

interface AdditionalRecipeImage {
  index: number;
  url: string | null;
  loading: boolean;
  error: boolean;
}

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

  readonly additionalImages =
    signal<AdditionalRecipeImage[]>([]);

  readonly videoUrl = signal<string | null>(null);
  readonly videoLoading = signal(false);
  readonly videoError = signal('');

  readonly hasOrigin = computed(() => {

    const recipe = this.recipe();

    return !!(
      recipe?.originCountry ||
      recipe?.originRegion ||
      recipe?.originCity
    );
  });

  readonly origin = computed(() => {

    const recipe = this.recipe();

    if (!recipe) {
      return '';
    }

    return [
      recipe.originCity,
      recipe.originRegion,
      recipe.originCountry
    ]
      .filter(value => !!value)
      .join(', ');
  });

  constructor() {

    this.destroyRef.onDestroy(() => {

      this.clearMedia();
    });

    this.route.paramMap.pipe(

      switchMap(params => {

        this.loading.set(true);
        this.error.set('');
        this.recipe.set(null);

        this.clearMedia();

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

            return merge(
              this.loadMainImage(recipe),
              this.loadAdditionalImages(recipe),
              this.loadVideo(recipe)
            );
          })
        );
      }),

      takeUntilDestroyed(this.destroyRef)

    ).subscribe();
  }

  private loadMainImage(recipe: RecipeDetailsResponse) {

    if (!recipe.mainImageUrl) {
      return EMPTY;
    }

    return this.recipeService.getRecipeImage(recipe.id).pipe(

      catchError(() => of(null)),

      tap(image => {

        if (image) {

          this.imageUrl.set(
            URL.createObjectURL(image)
          );
        }
      })
    );
  }

  private loadAdditionalImages(recipe: RecipeDetailsResponse) {

    const imageUrls = recipe.additionalImageUrls ?? [];

    if (imageUrls.length === 0) {
      return EMPTY;
    }

    this.additionalImages.set(

      imageUrls.map((_, index) => ({
        index,
        url: null,
        loading: true,
        error: false
      }))
    );

    const imageRequests = imageUrls.map((_, index) =>

      this.recipeService.getAdditionalImage(
        recipe.id,
        index
      ).pipe(

        catchError(() => of(null)),

        tap(image => {

          const url = image
            ? URL.createObjectURL(image)
            : null;

          this.additionalImages.update(images =>

            images.map(item =>

              item.index === index
                ? {
                    ...item,
                    url,
                    loading: false,
                    error: !image
                  }
                : item
            )
          );
        })
      )
    );

    return merge(...imageRequests);
  }

  private loadVideo(recipe: RecipeDetailsResponse) {

    if (!recipe.uploadedVideoUrl) {
      return EMPTY;
    }

    this.videoLoading.set(true);
    this.videoError.set('');

    return this.recipeService.getRecipeVideo(recipe.id).pipe(

      catchError(() => {

        this.videoError.set(
          'Došlo je do greške pri učitavanju videa.'
        );

        return of(null);
      }),

      tap(video => {

        this.videoLoading.set(false);

        if (video) {

          this.videoUrl.set(
            URL.createObjectURL(video)
          );
        }
      })
    );
  }

  onVideoPlaybackError(): void {

    this.clearVideo();

    this.videoError.set(
      'Video nije moguće reprodukovati.'
    );
  }

  private clearImage(): void {

    const url = this.imageUrl();

    if (url) {
      URL.revokeObjectURL(url);
    }

    this.imageUrl.set(null);
  }

  private clearAdditionalImages(): void {

    for (const image of this.additionalImages()) {

      if (image.url) {
        URL.revokeObjectURL(image.url);
      }
    }

    this.additionalImages.set([]);
  }

  private clearVideo(): void {

    const url = this.videoUrl();

    if (url) {
      URL.revokeObjectURL(url);
    }

    this.videoUrl.set(null);
    this.videoLoading.set(false);
    this.videoError.set('');
  }

  private clearMedia(): void {

    this.clearImage();
    this.clearAdditionalImages();
    this.clearVideo();
  }
}
