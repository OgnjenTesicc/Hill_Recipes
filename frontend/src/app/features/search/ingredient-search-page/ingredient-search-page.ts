import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, EMPTY, forkJoin, map, Observable, of, shareReplay, switchMap } from 'rxjs';

import { RecipeService } from '../../../core/services/recipe';
import { RecipeSearchService } from '../../../core/services/recipe-search';
import { RecipeAnalysis, RecipeAnalysisPage } from '../../../shared/models/recipe';
import { RecipeSummary } from '../../../shared/models/recipe-summary';

export const ANALYSIS_PAGE_SIZE = 12;
export const DEFAULT_MAX_MISSING = 2;
export const MAX_MISSING_LIMIT = 50;

interface AnalyzedRecipe {
  summary: RecipeSummary;
  missingIngredients: string[];
}

// Search by manually chosen ingredients. The chosen ids, the largest number of
// missing ingredients and the page are kept in the address
// (?ingredients=3,8&maxMissing=1&page=1), so the back button and a refresh keep them.
@Component({
  // eslint-disable-next-line @angular-eslint/prefer-standalone
  standalone: false,
  selector: 'app-ingredient-search-page',
  templateUrl: './ingredient-search-page.html',
  styleUrl: './ingredient-search-page.css',
})
export class IngredientSearchPage {
  private searchService = inject(RecipeSearchService);
  private recipeService = inject(RecipeService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  readonly maxMissingLimit = MAX_MISSING_LIMIT;
  readonly maxMissingControl = new FormControl<number | null>(DEFAULT_MAX_MISSING, [
    Validators.required,
    Validators.min(0),
    Validators.max(MAX_MISSING_LIMIT),
    Validators.pattern(/^\d+$/),
  ]);

  readonly selectedIds = signal<number[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly page = signal(0);
  readonly totalPages = signal(0);

  private readonly recipes = signal<AnalyzedRecipe[] | null>(null);
  readonly searched = computed(() => this.recipes() !== null);
  readonly ready = computed(() => this.split(true));
  readonly incomplete = computed(() => this.split(false));

  // Dish and diet names are loaded once and reused for every analysis.
  private readonly types$ = forkJoin({
    dishTypes: this.recipeService.getRecipeTypes('DISH'),
    dietTypes: this.recipeService.getRecipeTypes('DIET'),
  }).pipe(shareReplay(1));

  constructor() {
    inject(DestroyRef).onDestroy(() => this.showRecipes(null));

    this.route.queryParamMap
      .pipe(
        switchMap(params => {
          const ids = this.parseIds(params.get('ingredients'));
          const maxMissing = this.parseNumber(params.get('maxMissing'), DEFAULT_MAX_MISSING, MAX_MISSING_LIMIT);

          this.selectedIds.set(ids);
          this.error.set('');
          if (this.maxMissingControl.value !== maxMissing) {
            this.maxMissingControl.setValue(maxMissing, { emitEvent: false });
          }

          if (ids.length === 0) {
            this.loading.set(false);
            this.showRecipes(null);
            return EMPTY;
          }

          this.loading.set(true);
          return this.analyze(ids, maxMissing, this.parseNumber(params.get('page'), 0));
        }),
        takeUntilDestroyed(),
      )
      .subscribe(({ result, recipes }) => {
        this.showRecipes(recipes);
        this.page.set(result.page);
        this.totalPages.set(result.totalPages);
        this.loading.set(false);
      });

    // A change of the limit changes the results at once.
    this.maxMissingControl.valueChanges.pipe(takeUntilDestroyed()).subscribe(value => {
      if (this.maxMissingControl.valid) {
        this.changeAddress({ maxMissing: value, page: null });
      }
    });
  }

  onSelectionChange(ids: number[]): void {
    this.changeAddress({ ingredients: ids.length > 0 ? ids.join(',') : null, page: null });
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

  // "Nedostaje 1 namirnica", "Nedostaju 3 namirnice", "Nedostaje 5 namirnica".
  missingText(count: number): string {
    const lastTwo = count % 100;
    const last = count % 10;
    if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) {
      return `Nedostaju ${count} namirnice`;
    }
    return `Nedostaje ${count} namirnica`;
  }

  // Every change would otherwise be a separate step of the back button.
  private changeAddress(queryParams: Record<string, string | number | null>): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParamsHandling: 'merge',
      queryParams,
      replaceUrl: true,
    });
  }

  private split(ready: boolean): AnalyzedRecipe[] {
    return (this.recipes() ?? []).filter(item => (item.missingIngredients.length === 0) === ready);
  }

  private analyze(
    ids: number[],
    maxMissing: number,
    page: number,
  ): Observable<{ result: RecipeAnalysisPage; recipes: AnalyzedRecipe[] }> {
    return forkJoin({
      result: this.searchService.analyze(ids, maxMissing, page, ANALYSIS_PAGE_SIZE),
      types: this.types$,
    }).pipe(
      switchMap(({ result, types }) => {
        if (result.content.length === 0) {
          return of({ result, recipes: [] });
        }

        const typeName = (list: { id: number; name: string }[], id: number) =>
          list.find(type => type.id === id)?.name ?? 'Nepoznat tip';

        const requests = result.content.map(item =>
          this.withImage(item, typeName(types.dishTypes, item.recipe.dishTypeId), typeName(types.dietTypes, item.recipe.dietTypeId)),
        );
        return forkJoin(requests).pipe(
          // The addresses of the images are made last, so a cancelled request leaves none behind.
          map(items => ({
            result,
            recipes: items.map(({ analyzed, image }) => ({
              ...analyzed,
              summary: { ...analyzed.summary, imageUrl: image ? URL.createObjectURL(image) : undefined },
            })),
          })),
        );
      }),
      catchError((err: HttpErrorResponse) => {
        this.showRecipes(null);
        this.error.set(this.errorText(err));
        this.loading.set(false);
        return EMPTY;
      }),
    );
  }

  private withImage(
    { recipe, missingIngredients }: RecipeAnalysis,
    recipeType: string,
    diet: string,
  ): Observable<{ analyzed: AnalyzedRecipe; image: Blob | null }> {
    const summary: RecipeSummary = {
      id: recipe.id,
      title: recipe.name,
      description: '',
      preparationTime: recipe.preparationTime,
      servings: recipe.servings,
      authorUsername: recipe.authorUsername,
      recipeType,
      diet,
      averageRating: null,
      ratingCount: 0,
      createdAt: recipe.createdAt,
    };

    return this.recipeService.getRecipeImage(recipe.id).pipe(
      catchError(() => of(null)),
      map(image => ({ analyzed: { summary, missingIngredients }, image })),
    );
  }

  private showRecipes(recipes: AnalyzedRecipe[] | null): void {
    for (const { summary } of this.recipes() ?? []) {
      if (summary.imageUrl) {
        URL.revokeObjectURL(summary.imageUrl);
      }
    }
    this.recipes.set(recipes);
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

  // Anything in the address that is not an id is ignored.
  private parseIds(text: string | null): number[] {
    const ids = (text ?? '').split(',').filter(part => /^\d{1,15}$/.test(part));
    return [...new Set(ids.map(Number))];
  }

  private parseNumber(text: string | null, fallback: number, max = Number.MAX_SAFE_INTEGER): number {
    const value = text !== null && /^\d{1,6}$/.test(text) ? Number(text) : fallback;
    return value <= max ? value : fallback;
  }
}
