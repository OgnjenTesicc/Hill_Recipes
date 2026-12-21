import { Component, DestroyRef, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
  catchError,
  EMPTY,
  forkJoin,
  map,
  of,
  Subscription,
  switchMap
} from 'rxjs';

import { ProfileService } from '../../../core/services/profile';
import { RecipeService } from '../../../core/services/recipe';
import { AuthService } from '../../../core/services/auth';

import { Profile } from '../../../shared/models/profile';
import { RecipeSummary } from '../../../shared/models/recipe-summary';
import { ConfirmDialog } from '../../../shared/confirm-dialog/confirm-dialog';

@Component({
  // eslint-disable-next-line @angular-eslint/prefer-standalone
  standalone: false,
  selector: 'app-profile-page',
  templateUrl: './profile-page.html',
  styleUrl: './profile-page.css',
})
export class ProfilePage {

  private profileService = inject(ProfileService);
  private recipeService = inject(RecipeService);
  private authService = inject(AuthService);
  private route = inject(ActivatedRoute);
  private destroyRef = inject(DestroyRef);
  private router = inject(Router);
  private dialog = inject(MatDialog);

  readonly profile = signal<Profile | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly imageUrl = signal<string | null>(null);
  readonly isOwnProfile = signal(false);

  readonly recipes = signal<RecipeSummary[]>([]);
  readonly recipesLoading = signal(false);
  readonly recipesError = signal('');
  readonly hasMoreRecipes = signal(false);
  readonly deletingRecipeId = signal<number | null>(null);
  readonly recipeActionError = signal('');

  private readonly pageSize = 6;
  private nextPage = 0;

  private recipesSubscription?: Subscription;

  constructor() {

    this.destroyRef.onDestroy(() => {
      this.clearImage();
      this.resetRecipes();
    });

    this.route.paramMap.pipe(
      switchMap(params => {

        this.loading.set(true);
        this.error.set('');
        this.recipeActionError.set('');
        this.profile.set(null);
        this.clearImage();
        this.resetRecipes();

        const username = params.get('username');

        this.isOwnProfile.set(
          !username || username === this.authService.getUsername()
        );

        const request = username
          ? this.profileService.getProfile(username)
          : this.profileService.getMyProfile();

        return request.pipe(
          catchError((error: HttpErrorResponse) => {

            this.loading.set(false);

            this.error.set(
              error.status === 404
                ? 'Korisnik nije pronađen.'
                : 'Došlo je do greške pri učitavanju profila.'
            );

            return EMPTY;
          }),
          switchMap(profile => {

            this.profile.set(profile);
            this.loading.set(false);

            this.hasMoreRecipes.set(true);
            this.loadMoreRecipes();

            if (!profile.profileImageUrl) {
              return of(null);
            }

            return this.profileService
              .getProfileImage(profile.username)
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

  editRecipe(recipe: RecipeSummary): void {

    if (!this.isOwnProfile() ||
        recipe.authorUsername !== this.authService.getUsername() ||
        this.deletingRecipeId() !== null) {
      return;
    }

    this.router.navigate(['/recipes', recipe.id, 'edit']);
  }

  deleteRecipe(recipe: RecipeSummary): void {

    if (!this.isOwnProfile() ||
        recipe.authorUsername !== this.authService.getUsername() ||
        this.deletingRecipeId() !== null) {
      return;
    }

    this.recipeActionError.set('');
    this.deletingRecipeId.set(recipe.id);

    this.dialog.open(ConfirmDialog, {
      data: {
        title: 'Brisanje recepta',
        message: 'Da li ste sigurni da želite da obrišete ovaj recept?',
        confirmLabel: 'Obriši',
        cancelLabel: 'Otkaži'
      }
    }).afterClosed().pipe(
      switchMap(confirmed => {

        if (confirmed !== true ||
            !this.isOwnProfile() ||
            this.profile()?.username !== recipe.authorUsername) {

          this.deletingRecipeId.set(null);
          return EMPTY;
        }

        return this.recipeService.deleteRecipe(recipe.id);
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: () => {

        this.deletingRecipeId.set(null);

        if (!this.isOwnProfile() ||
            this.profile()?.username !== recipe.authorUsername) {
          return;
        }

        this.profile.update(profile => profile ? {
          ...profile,
          publishedRecipeCount: Math.max(0, profile.publishedRecipeCount - 1)
        } : null);

        this.resetRecipes();
        this.hasMoreRecipes.set(true);
        this.loadMoreRecipes();
      },
      error: (error: HttpErrorResponse) => {

        this.deletingRecipeId.set(null);

        if (this.profile()?.username !== recipe.authorUsername) {
          return;
        }

        this.recipeActionError.set(
          error.status === 403
            ? 'Možete obrisati samo sopstveni recept.'
            : 'Došlo je do greške pri brisanju recepta.'
        );
      }
    });
  }

  loadMoreRecipes(): void {

    const profile = this.profile();

    if (
      !profile ||
      this.recipesLoading() ||
      !this.hasMoreRecipes()
    ) {
      return;
    }

    this.recipesLoading.set(true);
    this.recipesError.set('');

    this.recipesSubscription = forkJoin({

      page: this.recipeService.getRecipesByAuthor(
        profile.username,
        this.nextPage,
        this.pageSize
      ),

      dishTypes: this.recipeService.getRecipeTypes('DISH'),
      dietTypes: this.recipeService.getRecipeTypes('DIET')

    }).pipe(
      switchMap(({ page, dishTypes, dietTypes }) => {

        if (page.content.length === 0) {
          return of({
            page,
            items: []
          });
        }

        const requests = page.content.map(recipe => {

          const summary: RecipeSummary = {
            id: recipe.id,
            title: recipe.name,
            description: '',
            preparationTime: recipe.preparationTime,
            servings: recipe.servings,
            authorUsername: recipe.authorUsername,

            recipeType: dishTypes.find(
              type => type.id === recipe.dishTypeId
            )?.name ?? 'Nepoznat tip',

            diet: dietTypes.find(
              type => type.id === recipe.dietTypeId
            )?.name ?? 'Nepoznat tip',

            averageRating: null,
            ratingCount: 0,
            createdAt: recipe.createdAt
          };

          return this.recipeService.getRecipeImage(recipe.id).pipe(
            catchError(() => of(null)),
            map(image => ({
              summary,
              image
            }))
          );
        });

        return forkJoin(requests).pipe(
          map(items => ({
            page,
            items
          }))
        );
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: ({ page, items }) => {

        const newRecipes: RecipeSummary[] = items.map(
          ({ summary, image }) => ({
            ...summary,
            imageUrl: image
              ? URL.createObjectURL(image)
              : undefined
          })
        );

        this.recipes.update(
          current => [...current, ...newRecipes]
        );

        this.nextPage = page.page + 1;
        this.hasMoreRecipes.set(!page.last);
        this.recipesLoading.set(false);
      },
      error: () => {

        this.recipesError.set(
          'Došlo je do greške pri učitavanju recepata.'
        );

        this.recipesLoading.set(false);
      }
    });
  }

  private resetRecipes(): void {

    this.recipesSubscription?.unsubscribe();

    for (const recipe of this.recipes()) {

      if (recipe.imageUrl) {
        URL.revokeObjectURL(recipe.imageUrl);
      }
    }

    this.recipes.set([]);
    this.recipesLoading.set(false);
    this.recipesError.set('');
    this.hasMoreRecipes.set(false);

    this.nextPage = 0;
  }

  private clearImage(): void {

    const url = this.imageUrl();

    if (url) {
      URL.revokeObjectURL(url);
    }

    this.imageUrl.set(null);
  }
}
