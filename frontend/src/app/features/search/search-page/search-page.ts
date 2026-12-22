import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, Validators } from '@angular/forms';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { catchError, forkJoin, map, of, shareReplay, Subscription, switchMap } from 'rxjs';

import { RecipeService } from '../../../core/services/recipe';
import { RecipeSearchFilters, RecipeSearchService } from '../../../core/services/recipe-search';
import { RecipePageResponse } from '../../../shared/models/recipe';
import { RecipeSummary } from '../../../shared/models/recipe-summary';

export const SEARCH_PAGE_SIZE = 12;
export const SEARCH_NAME_MAX_LENGTH = 100;
export const SEARCH_TIME_MAX_VALUE = 9999;

type TimeUnit = 'MIN' | 'HOUR';

type ListFilterKey = 'mealTypes' | 'dishTypes' | 'dietTypes' | 'withoutAllergens';

interface FilterOption {
  id: number;
  name: string;
}

interface AppliedFilter {
  key: ListFilterKey;
  id: number;
  label: string;
}

// Search by recipe name, preparation time, types and allergens. Everything is
// kept in the address (?q=pita&minTime=10&maxTime=120&dishTypes=2,5&page=1), so
// the browser back button and a page refresh work.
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

  // Each limit has its own unit, so "10 minutes to 2 hours" can be entered.
  readonly minTime = this.createTimeLimit();
  readonly maxTime = this.createTimeLimit();

  // Filters whose values are chosen from the lists of the server.
  readonly listFilters: { key: ListFilterKey; label: string; control: FormControl<number[]> }[] = [
    { key: 'mealTypes', label: 'Tip obroka', control: this.createListControl() },
    { key: 'dishTypes', label: 'Tip jela', control: this.createListControl() },
    { key: 'dietTypes', label: 'Tip ishrane', control: this.createListControl() },
    { key: 'withoutAllergens', label: 'Bez alergena', control: this.createListControl() },
  ];
  readonly options = signal<Record<ListFilterKey, FilterOption[]>>({
    mealTypes: [],
    dishTypes: [],
    dietTypes: [],
    withoutAllergens: [],
  });

  // Filters of the shown results. Each one can be removed on its own.
  private readonly applied = signal<RecipeSearchFilters | null>(null);
  readonly appliedFilters = computed<AppliedFilter[]>(() => {
    const filters = this.applied();
    if (!filters) {
      return [];
    }
    return this.listFilters.flatMap(({ key }) =>
      this.options()[key]
        .filter(option => filters[key].includes(option.id))
        .map(option => ({
          key,
          id: option.id,
          label: key === 'withoutAllergens' ? `bez: ${option.name}` : option.name,
        })),
    );
  });

  readonly recipes = signal<RecipeSummary[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  // Text that was searched for (shown in the "nothing found" message).
  readonly searchedText = signal('');
  readonly searchedByTime = signal(false);
  readonly searchedByLists = signal(false);
  readonly searched = signal(false);
  readonly page = signal(0);
  readonly totalPages = signal(0);
  readonly totalElements = signal(0);

  // The lists are loaded once and reused for every search.
  private readonly lists$ = forkJoin({
    mealTypes: this.recipeService.getRecipeTypes('MEAL'),
    dishTypes: this.recipeService.getRecipeTypes('DISH'),
    dietTypes: this.recipeService.getRecipeTypes('DIET'),
    withoutAllergens: this.searchService.getAllergens(),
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

      const minTime = this.parseMinutes(params.get('minTime'));
      const maxTime = this.parseMinutes(params.get('maxTime'));

      this.nameControl.setValue(text);
      this.showTimeLimit(this.minTime, minTime);
      this.showTimeLimit(this.maxTime, maxTime);

      const lists = this.parseLists(params);
      for (const { key, control } of this.listFilters) {
        control.setValue(lists[key]);
      }

      const filters = { name: text.trim(), minTime, maxTime, ...lists };
      this.applied.set(filters);
      this.runSearch(filters, Number.isInteger(pageNumber) && pageNumber > 0 ? pageNumber : 0);
    });
  }

  // The browser must not send the form (that would reload the page).
  onSubmit(event: Event): void {
    event.preventDefault();
    this.submit();
  }

  // "Pretraži" button / Enter: goes to the first page of the new search.
  submit(): void {
    if (this.nameControl.invalid || this.timeError()) {
      return;
    }

    const text = this.nameControl.value.trim();
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        q: text || null,
        minTime: this.toMinutes(this.minTime),
        maxTime: this.toMinutes(this.maxTime),
        ...Object.fromEntries(
          this.listFilters.map(({ key, control }) => [key, this.toAddress(control.value)]),
        ),
        page: null,
      },
    });
  }

  // True when any filter is entered or applied. The name is not a filter.
  hasFilters(): boolean {
    const applied = this.applied();
    return (
      this.minTime.value.value !== null ||
      this.maxTime.value.value !== null ||
      this.listFilters.some(({ control }) => control.value.length > 0) ||
      (!!applied &&
        (applied.minTime !== null ||
          applied.maxTime !== null ||
          this.listFilters.some(({ key }) => applied[key].length > 0)))
    );
  }

  // Removes all filters at once and searches again. The name stays.
  clearFilters(): void {
    // The fields are emptied here too, because the address does not change when
    // the filters were only entered and not searched with.
    for (const limit of [this.minTime, this.maxTime]) {
      limit.value.setValue(null);
      limit.unit.setValue('MIN');
    }
    for (const { control } of this.listFilters) {
      control.setValue([]);
    }

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { q: this.applied()?.name || null },
    });
  }

  // Removes one chosen value and searches again.
  removeFilter(filter: AppliedFilter): void {
    const left = (this.applied()?.[filter.key] ?? []).filter(id => id !== filter.id);

    this.router.navigate([], {
      relativeTo: this.route,
      queryParamsHandling: 'merge',
      queryParams: { [filter.key]: this.toAddress(left), page: null },
    });
  }

  // Message shown under the time fields, or an empty text when they are fine.
  timeError(): string {
    if (this.minTime.value.invalid || this.maxTime.value.invalid) {
      return `Vreme mora biti broj od 0 do ${SEARCH_TIME_MAX_VALUE}.`;
    }

    const min = this.toMinutes(this.minTime);
    const max = this.toMinutes(this.maxTime);
    if (min !== null && max !== null && min > max) {
      return 'Minimalno vreme ne može biti veće od maksimalnog.';
    }
    return '';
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

  // Shown when no recipe satisfies the search.
  nothingFoundText(): string {
    const name = this.searchedText();

    if (this.searchedByLists()) {
      return name
        ? `Nije pronađen nijedan recept za "${name}" uz izabrane filtere.`
        : 'Nema recepata za izabrane filtere.';
    }

    const time = this.searchedByTime() ? ' u zadatom vremenu pripreme' : '';
    return name ? `Nije pronađen nijedan recept za "${name}"${time}.` : `Nema recepata${time}.`;
  }

  private createListControl(): FormControl<number[]> {
    return new FormControl<number[]>([], { nonNullable: true });
  }

  // "2,5" in the address. An empty list is left out of it.
  private toAddress(ids: number[]): string | null {
    return ids.length > 0 ? ids.join(',') : null;
  }

  private parseLists(params: ParamMap): Record<ListFilterKey, number[]> {
    return {
      mealTypes: this.parseIds(params.get('mealTypes')),
      dishTypes: this.parseIds(params.get('dishTypes')),
      dietTypes: this.parseIds(params.get('dietTypes')),
      withoutAllergens: this.parseIds(params.get('withoutAllergens')),
    };
  }

  // Anything in the address that is not an id is ignored.
  private parseIds(text: string | null): number[] {
    const ids = (text ?? '').split(',').filter(part => /^\d{1,15}$/.test(part));
    return [...new Set(ids.map(Number))];
  }

  private createTimeLimit() {
    return {
      value: new FormControl<number | null>(null, [
        Validators.min(0),
        Validators.max(SEARCH_TIME_MAX_VALUE),
      ]),
      unit: new FormControl<TimeUnit>('MIN', { nonNullable: true }),
    };
  }

  // The server works only with minutes, so hours are converted (1.5 h = 90).
  private toMinutes(limit: typeof this.minTime): number | null {
    const value = limit.value.value;
    if (value === null) {
      return null;
    }
    return Math.round(limit.unit.value === 'HOUR' ? value * 60 : value);
  }

  // A limit from the address. Anything that is not a whole number is ignored.
  private parseMinutes(text: string | null): number | null {
    return text !== null && /^\d{1,6}$/.test(text) ? Number(text) : null;
  }

  // Writes a limit from the address into the fields. Full hours are shown in
  // hours, but what the user has already typed (e.g. 120 minutes) is kept.
  private showTimeLimit(limit: typeof this.minTime, minutes: number | null): void {
    if (this.toMinutes(limit) === minutes) {
      return;
    }

    const fullHours = minutes !== null && minutes > 0 && minutes % 60 === 0;
    limit.unit.setValue(fullHours || (minutes ?? 0) > SEARCH_TIME_MAX_VALUE ? 'HOUR' : 'MIN');
    limit.value.setValue(
      minutes !== null && limit.unit.value === 'HOUR' ? minutes / 60 : minutes,
    );
  }

  private runSearch(filters: RecipeSearchFilters, page: number): void {
    this.searchSubscription?.unsubscribe();
    this.loading.set(true);
    this.error.set('');

    this.searchSubscription = forkJoin({
      result: this.searchService.search(filters, page, SEARCH_PAGE_SIZE),
      lists: this.lists$,
    })
      .pipe(
        switchMap(({ result, lists }) => {
          this.options.set(lists);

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
                lists.dishTypes.find(type => type.id === recipe.dishTypeId)?.name ?? 'Nepoznat tip',
              diet:
                lists.dietTypes.find(type => type.id === recipe.dietTypeId)?.name ?? 'Nepoznat tip',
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
        next: ({ result, items }) => this.showResult(filters, result, items),
        error: (err: HttpErrorResponse) => {
          this.clearRecipes();
          this.error.set(this.errorText(err));
          this.loading.set(false);
        },
      });
  }

  private showResult(
    filters: RecipeSearchFilters,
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
    this.searchedText.set(filters.name);
    this.searchedByTime.set(filters.minTime !== null || filters.maxTime !== null);
    this.searchedByLists.set(this.listFilters.some(({ key }) => filters[key].length > 0));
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
