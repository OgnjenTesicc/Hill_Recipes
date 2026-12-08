import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, forkJoin, map, of, shareReplay, Subscription, switchMap } from 'rxjs';

import { RecipeService } from '../../../core/services/recipe';
import { RecipeSearchService } from '../../../core/services/recipe-search';
import { RecipePageResponse } from '../../../shared/models/recipe';
import { RecipeSummary } from '../../../shared/models/recipe-summary';

export const SEARCH_PAGE_SIZE = 12;
export const SEARCH_NAME_MAX_LENGTH = 100;

// Search by recipe name. The text and the page are kept in the address
// (?q=pita&page=1), so the browser back button and a page refresh work.
@Component({
  // eslint-disable-next-line @angular-eslint/prefer-standalone
  standalone: false,
  selector: 'app-search-page',
  templateUrl: './search-page.html',
  styleUrl: './search-page.css',
})
export class SearchPage {
  private searchService = inject(RecipeSearchService);
  private recipeService = inject(RecipeService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  readonly nameControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.maxLength(SEARCH_NAME_MAX_LENGTH)],
  });
  readonly maxLength = SEARCH_NAME_MAX_LENGTH;

  readonly recipes = signal<RecipeSummary[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  // Text that was searched for (shown in the "nothing found" message).
  readonly searchedText = signal('');
  readonly searched = signal(false);
  readonly page = signal(0);
  readonly totalPages = signal(0);
  readonly totalElements = signal(0);

  // Dish and diet names are loaded once and reused for every search.
  private readonly types$ = forkJoin({
    dishTypes: this.recipeService.getRecipeTypes('DISH'),
    dietTypes: this.recipeService.getRecipeTypes('DIET'),
  }).pipe(shareReplay(1));

  private searchSubscription?: Subscription;

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.searchSubscription?.unsubscribe();
      this.clearRecipes();
    });

    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe(params => {
      const text = params.get('q') ?? '';
      const pageNumber = Number(params.get('page'));

      this.nameControl.setValue(text);
      this.runSearch(text.trim(), Number.isInteger(pageNumber) && pageNumber > 0 ? pageNumber : 0);
    });
  }

  // The browser must not send the form (that would reload the page).
  onSubmit(event: Event): void {
    event.preventDefault();
    this.submit();
  }

  // "Pretraži" button / Enter: goes to the first page of the new search.
  submit(): void {
    if (this.nameControl.invalid) {
      return;
    }

    const text = this.nameControl.value.trim();
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { q: text || null, page: null },
    });
  }

  goToPage(page: number): void {
    if (page < 0 || page >= this.totalPages() || this.loading()) {
      return;
    }

    this.router.navigate([], {
      relativeTo: this.route,
      queryParamsHandling: 'merge',
      queryParams: { page: page || null },
    });
  }

  // "1 recept", "2 recepta", "5 recepata", "11 recepata", "21 recept".
  foundText(count: number): string {
    const lastTwo = count % 100;
    const last = count % 10;
    let word = 'recepata';
    if (lastTwo < 11 || lastTwo > 14) {
      if (last === 1) {
        word = 'recept';
      } else if (last >= 2 && last <= 4) {
        word = 'recepta';
      }
    }
    return `${count} ${word} pronađeno`;
  }

  private runSearch(text: string, page: number): void {
    this.searchSubscription?.unsubscribe();
    this.loading.set(true);
    this.error.set('');

    this.searchSubscription = forkJoin({
      result: this.searchService.searchByName(text, page, SEARCH_PAGE_SIZE),
      types: this.types$,
    })
      .pipe(
        switchMap(({ result, types }) => {
          if (result.content.length === 0) {
            return of({ result, items: [] });
          }

          const requests = result.content.map(recipe => {
            const summary: RecipeSummary = {
              id: recipe.id,
              title: recipe.name,
              description: '',
              preparationTime: recipe.preparationTime,
              servings: recipe.servings,
              authorUsername: recipe.authorUsername,
              recipeType:
                types.dishTypes.find(type => type.id === recipe.dishTypeId)?.name ?? 'Nepoznat tip',
              diet:
                types.dietTypes.find(type => type.id === recipe.dietTypeId)?.name ?? 'Nepoznat tip',
              averageRating: null,
              ratingCount: 0,
              createdAt: recipe.createdAt,
            };

            return this.recipeService.getRecipeImage(recipe.id).pipe(
              catchError(() => of(null)),
              map(image => ({ summary, image })),
            );
          });

          return forkJoin(requests).pipe(map(items => ({ result, items })));
        }),
      )
      .subscribe({
        next: ({ result, items }) => this.showResult(text, result, items),
        error: (err: HttpErrorResponse) => {
          this.clearRecipes();
          this.error.set(this.errorText(err));
          this.loading.set(false);
        },
      });
  }

  private showResult(
    text: string,
    result: RecipePageResponse,
    items: { summary: RecipeSummary; image: Blob | null }[],
  ): void {
    this.clearRecipes();
    this.recipes.set(
      items.map(({ summary, image }) => ({
        ...summary,
        imageUrl: image ? URL.createObjectURL(image) : undefined,
      })),
    );
    this.searchedText.set(text);
    this.searched.set(true);
    this.page.set(result.page);
    this.totalPages.set(result.totalPages);
    this.totalElements.set(result.totalElements);
    this.loading.set(false);
  }

  private errorText(err: HttpErrorResponse): string {
    if (err.status === 401) {
      return 'Pretragu mogu da koriste samo prijavljeni korisnici.';
    }
    if (err.status === 400 && typeof err.error === 'string' && err.error.trim()) {
      return err.error;
    }
    return 'Došlo je do greške pri pretrazi. Pokušajte ponovo.';
  }

  private clearRecipes(): void {
    for (const recipe of this.recipes()) {
      if (recipe.imageUrl) {
        URL.revokeObjectURL(recipe.imageUrl);
      }
    }
    this.recipes.set([]);
  }
}
