import {
  Component,
  DestroyRef,
  computed,
  inject,
  signal
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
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
import { AuthService } from '../../../core/services/auth';
import { ConfirmDialog } from '../../../shared/confirm-dialog/confirm-dialog';
import {
  PreparationType,
  RecipeDetailsResponse
} from '../../../shared/models/recipe';

interface AdditionalRecipeImage {
  index: number;
  url: string | null;
  loading: boolean;
  error: boolean;
}

interface StepRecipeImage extends AdditionalRecipeImage {
  stepOrder: number;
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
  private authService = inject(AuthService);
  private router = inject(Router);
  private dialog = inject(MatDialog);

  readonly recipe = signal<RecipeDetailsResponse | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly imageUrl = signal<string | null>(null);

  readonly deleting = signal(false);
  readonly deleteError = signal('');

  readonly isOwnRecipe = computed(() => {
    const recipe = this.recipe();
    return !!recipe &&
      recipe.authorUsername === this.authService.getUsername();
  });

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

  readonly stepImages =
  signal<StepRecipeImage[]>([]);

  readonly steps = computed(() => {

  return [...(this.recipe()?.steps ?? [])]
    .sort((first, second) =>
      first.stepOrder - second.stepOrder
    );
  });

private readonly preparationTypeLabels:
  Record<PreparationType, string> = {

    BOILING: 'Kuvanje',
    BAKING: 'Pečenje',
    FRYING: 'Prženje',
    STEWING: 'Dinstanje',
    GRILLING: 'Grilovanje',
    BREADING: 'Pohovanje',
    STEAMING: 'Kuvanje na pari',
    NO_HEAT: 'Priprema bez termičke obrade',
    OTHER: 'Ostalo'
  };

  constructor() {

    this.destroyRef.onDestroy(() => {

      this.clearMedia();
    });

    this.route.paramMap.pipe(

      switchMap(params => {

        this.loading.set(true);
        this.error.set('');
        this.deleteError.set('');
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
              this.loadStepImages(recipe),
              this.loadVideo(recipe)
            );
          })
        );
      }),

      takeUntilDestroyed(this.destroyRef)

    ).subscribe();
  }

  editRecipe(): void {

    const recipe = this.recipe();

    if (!recipe || !this.isOwnRecipe() || this.deleting()) {
      return;
    }

    this.router.navigate(['/recipes', recipe.id, 'edit']);
  }

  deleteRecipe(): void {

    const recipe = this.recipe();

    if (!recipe || !this.isOwnRecipe() || this.deleting()) {
      return;
    }

    this.deleteError.set('');
    this.deleting.set(true);

    this.dialog.open(ConfirmDialog, {
      data: {
        title: 'Brisanje recepta',
        message: 'Da li ste sigurni da želite da obrišete ovaj recept?',
        confirmLabel: 'Obriši',
        cancelLabel: 'Otkaži'
      }
    }).afterClosed().pipe(
      switchMap(confirmed => {

        if (confirmed !== true || this.recipe()?.id !== recipe.id) {
          this.deleting.set(false);
          return EMPTY;
        }

        return this.recipeService.deleteRecipe(recipe.id);
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: () => {

        this.deleting.set(false);

        if (this.recipe()?.id === recipe.id) {
          this.router.navigate(['/profile']);
        }
      },
      error: (error: HttpErrorResponse) => {

        this.deleting.set(false);

        this.deleteError.set(
          error.status === 403
            ? 'Možete obrisati samo sopstveni recept.'
            : error.status === 404
              ? 'Recept nije pronađen.'
              : 'Došlo je do greške pri brisanju recepta.'
        );
      }
    });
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
    this.clearStepImages();
    this.clearVideo();
  }

  getPreparationTypeLabel(
  type: PreparationType
): string {

  return this.preparationTypeLabels[type];
}

getStepImages(
  stepOrder: number
): StepRecipeImage[] {

  return this.stepImages().filter(
    image => image.stepOrder === stepOrder
  );
}

private loadStepImages(
  recipe: RecipeDetailsResponse
) {

  const images: StepRecipeImage[] =
    (recipe.steps ?? []).flatMap(step =>

      step.imageUrls.map((_, index) => ({
        stepOrder: step.stepOrder,
        index,
        url: null,
        loading: true,
        error: false
      }))
    );

  if (images.length === 0) {
    return EMPTY;
  }

  this.stepImages.set(images);

  const imageRequests = images.map(item =>

    this.recipeService.getStepImage(
      recipe.id,
      item.stepOrder,
      item.index
    ).pipe(

      catchError(() => of(null)),

      tap(image => {

        const url = image
          ? URL.createObjectURL(image)
          : null;

        this.stepImages.update(images =>

          images.map(current =>

            current.stepOrder === item.stepOrder &&
            current.index === item.index

              ? {
                  ...current,
                  url,
                  loading: false,
                  error: !image
                }

              : current
          )
        );
      })
    )
  );

  return merge(...imageRequests);
}

private clearStepImages(): void {

  for (const image of this.stepImages()) {

    if (image.url) {
      URL.revokeObjectURL(image.url);
    }
  }

  this.stepImages.set([]);
}
}
