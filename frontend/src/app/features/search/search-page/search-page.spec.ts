import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { MatSelectModule } from '@angular/material/select';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';

import { SearchPage } from './search-page';
import { RecipeService } from '../../../core/services/recipe';
import { RecipeSearchFilters, RecipeSearchService } from '../../../core/services/recipe-search';
import { RecipeCard } from '../../../shared/recipe-card/recipe-card';
import { RecipePageResponse, RecipeResponse } from '../../../shared/models/recipe';

describe('SearchPage', () => {
  let fixture: ComponentFixture<SearchPage>;
  let component: SearchPage;
  let params: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  let navigate: ReturnType<typeof vi.spyOn>;

  const searchService = { search: vi.fn(), getAllergens: vi.fn() };
  const recipeService = { getRecipeTypes: vi.fn(), getRecipeImage: vi.fn() };

  const recipe = (id: number, name: string): RecipeResponse => ({
    id,
    name,
    authorUsername: 'marko',
    mealTypeId: 1,
    dishTypeId: 2,
    dietTypeId: 3,
    servings: 4,
    preparationTime: 30,
    mainImageUrl: `/api/recipes/${id}/image`,
    authorRegion: null,
    createdAt: '2026-12-01T10:00:00',
  });

  const page = (content: RecipeResponse[], over: Partial<RecipePageResponse> = {}): RecipePageResponse => ({
    content,
    page: 0,
    size: 12,
    totalElements: content.length,
    totalPages: content.length ? 1 : 0,
    last: true,
    ...over,
  });

  const setup = async (queryParams: Record<string, string>, result: RecipePageResponse) => {
    searchService.search.mockReset();
    searchService.getAllergens.mockReset();
    recipeService.getRecipeTypes.mockReset();
    recipeService.getRecipeImage.mockReset();

    searchService.search.mockReturnValue(of(result));
    searchService.getAllergens.mockReturnValue(of([{ id: 7, name: 'kikiriki' }, { id: 8, name: 'mleko' }]));
    recipeService.getRecipeTypes.mockImplementation((kind: 'MEAL' | 'DISH' | 'DIET') =>
      of(
        {
          MEAL: [{ id: 1, kind: 'MEAL', name: 'Doručak' }],
          DISH: [{ id: 2, kind: 'DISH', name: 'Pita' }, { id: 5, kind: 'DISH', name: 'Sendvič' }],
          DIET: [{ id: 3, kind: 'DIET', name: 'Vegetarijansko' }],
        }[kind],
      ),
    );
    recipeService.getRecipeImage.mockReturnValue(of(new Blob(['x'])));
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);

    params = new BehaviorSubject(convertToParamMap(queryParams));

    await TestBed.configureTestingModule({
      declarations: [SearchPage],
      imports: [ReactiveFormsModule, MatSelectModule, RecipeCard],
      providers: [
        provideRouter([]),
        { provide: RecipeSearchService, useValue: searchService },
        { provide: RecipeService, useValue: recipeService },
        { provide: ActivatedRoute, useValue: { queryParamMap: params.asObservable() } },
      ],
    }).compileComponents();

    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    fixture = TestBed.createComponent(SearchPage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  };

  const filters = (name: string, minTime: number | null = null, maxTime: number | null = null): RecipeSearchFilters => ({
    name,
    minTime,
    maxTime,
    mealTypes: [],
    dishTypes: [],
    dietTypes: [],
    withoutAllergens: [],
  });
  const noLists = { mealTypes: null, dishTypes: null, dietTypes: null, withoutAllergens: null };
  const control = (key: string) => component.listFilters.find(filter => filter.key === key)!.control;
  const chips = () =>
    [...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('.applied-filter')];
  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';
  const cards = () => (fixture.nativeElement as HTMLElement).querySelectorAll('app-recipe-card');

  it('searches with the text from the address and shows the recipe cards', async () => {
    await setup({ q: 'pita' }, page([recipe(1, 'Pita sa sirom'), recipe(2, 'Pita od jabuka')]));

    expect(searchService.search).toHaveBeenCalledWith(filters('pita'), 0, 12);
    expect(component.nameControl.value).toBe('pita');
    expect(cards().length).toBe(2);
    expect(text()).toContain('Pita sa sirom');
    expect(text()).toContain('Vegetarijansko');
    expect(text()).toContain('2 recepta pronađeno');
  });

  it('shows all recipes when the address has no text', async () => {
    await setup({}, page([recipe(1, 'Gulaš')]));

    expect(searchService.search).toHaveBeenCalledWith(filters(''), 0, 12);
    expect(cards().length).toBe(1);
  });

  it('shows a message when nothing is found', async () => {
    await setup({ q: 'xyz' }, page([]));

    expect(cards().length).toBe(0);
    expect(text()).toContain('Nije pronađen nijedan recept za "xyz".');
  });

  it('still shows the recipe when its image cannot be loaded', async () => {
    await setup({ q: 'pita' }, page([recipe(1, 'Pita sa sirom')]));
    recipeService.getRecipeImage.mockReturnValue(throwError(() => new Error('fail')));

    params.next(convertToParamMap({ q: 'pita', page: '0' }));
    await fixture.whenStable();

    expect(cards().length).toBe(1);
    expect(text()).toContain('Pita sa sirom');
  });

  it('puts the trimmed text in the address when the form is submitted', async () => {
    await setup({}, page([]));

    component.nameControl.setValue('  pita  ');
    component.submit();

    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate.mock.calls[0][1].queryParams).toEqual({
      q: 'pita',
      minTime: null,
      maxTime: null,
      ...noLists,
      page: null,
    });
  });

  it('searches when the form is sent and does not reload the page', async () => {
    await setup({}, page([]));
    const input = (fixture.nativeElement as HTMLElement).querySelector('input') as HTMLInputElement;
    input.value = 'pita';
    input.dispatchEvent(new Event('input'));

    const event = new Event('submit', { cancelable: true });
    ((fixture.nativeElement as HTMLElement).querySelector('form') as HTMLFormElement).dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate.mock.calls[0][1].queryParams).toEqual({
      q: 'pita',
      minTime: null,
      maxTime: null,
      ...noLists,
      page: null,
    });
  });

  it('does not search when the text is too long', async () => {
    await setup({}, page([]));

    component.nameControl.setValue('a'.repeat(101));
    component.submit();

    expect(navigate).not.toHaveBeenCalled();
  });

  it('shows the page number and goes to the next page', async () => {
    await setup({ q: 'pita' }, page([recipe(1, 'Pita')], { totalPages: 3, last: false, totalElements: 30 }));

    expect(text()).toContain('Strana 1 od 3');

    component.goToPage(1);

    expect(navigate.mock.calls[0][1].queryParams).toEqual({ page: 1 });
  });

  it('asks for the page from the address', async () => {
    await setup({ q: 'pita', page: '2' }, page([recipe(1, 'Pita')], { page: 2, totalPages: 3 }));

    expect(searchService.search).toHaveBeenCalledWith(filters('pita'), 2, 12);
    expect(text()).toContain('Strana 3 od 3');
  });

  it('shows an error when the search fails', async () => {
    await setup({ q: 'pita' }, page([]));
    searchService.search.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 500 })),
    );

    params.next(convertToParamMap({ q: 'kolac' }));
    await fixture.whenStable();

    expect(text()).toContain('Došlo je do greške pri pretrazi.');
    expect(cards().length).toBe(0);
  });

  it('writes the number of found recipes in correct Serbian', async () => {
    await setup({}, page([]));

    expect(component.foundText(1)).toBe('1 recept pronađeno');
    expect(component.foundText(3)).toBe('3 recepta pronađeno');
    expect(component.foundText(5)).toBe('5 recepata pronađeno');
    expect(component.foundText(11)).toBe('11 recepata pronađeno');
    expect(component.foundText(21)).toBe('21 recept pronađeno');
    expect(component.foundText(24)).toBe('24 recepta pronađeno');
  });

  it('sends the time limits in minutes when they are entered in different units', async () => {
    await setup({}, page([]));

    component.minTime.value.setValue(10);
    component.maxTime.value.setValue(2);
    component.maxTime.unit.setValue('HOUR');
    component.submit();

    expect(navigate.mock.calls[0][1].queryParams).toEqual({
      q: null,
      minTime: 10,
      maxTime: 120,
      ...noLists,
      page: null,
    });
  });

  it('searches with only one time limit', async () => {
    await setup({ maxTime: '45' }, page([]));

    expect(searchService.search).toHaveBeenCalledWith(filters('', null, 45), 0, 12);
    expect(component.minTime.value.value).toBeNull();
    expect(component.maxTime.value.value).toBe(45);
    expect(text()).toContain('Nema recepata u zadatom vremenu pripreme.');
  });

  it('shows full hours from the address in hours', async () => {
    await setup({ minTime: '10', maxTime: '120' }, page([]));

    expect(searchService.search).toHaveBeenCalledWith(filters('', 10, 120), 0, 12);
    expect(component.minTime.unit.value).toBe('MIN');
    expect(component.maxTime.value.value).toBe(2);
    expect(component.maxTime.unit.value).toBe('HOUR');
  });

  it('keeps the unit that the user has chosen', async () => {
    await setup({}, page([]));

    component.maxTime.value.setValue(120);
    params.next(convertToParamMap({ maxTime: '120' }));

    expect(component.maxTime.value.value).toBe(120);
    expect(component.maxTime.unit.value).toBe('MIN');
  });

  it('ignores time limits from the address that are not numbers', async () => {
    await setup({ minTime: 'abc', maxTime: '-5' }, page([]));

    expect(searchService.search).toHaveBeenCalledWith(filters(''), 0, 12);
  });

  it('does not search when the minimum is greater than the maximum', async () => {
    await setup({}, page([]));

    component.minTime.value.setValue(2);
    component.minTime.unit.setValue('HOUR');
    component.maxTime.value.setValue(30);
    component.submit();

    expect(navigate).not.toHaveBeenCalled();
    expect(component.timeError()).toBe('Minimalno vreme ne može biti veće od maksimalnog.');
  });

  it('does not search when the time is negative', async () => {
    await setup({}, page([]));

    component.minTime.value.setValue(-1);
    component.submit();

    expect(navigate).not.toHaveBeenCalled();
    expect(component.timeError()).not.toBe('');
  });

  it('offers the values from the lists of the server', async () => {
    await setup({}, page([]));

    expect(component.options().mealTypes.map(o => o.name)).toEqual(['Doručak']);
    expect(component.options().dishTypes.map(o => o.name)).toEqual(['Pita', 'Sendvič']);
    expect(component.options().dietTypes.map(o => o.name)).toEqual(['Vegetarijansko']);
    expect(component.options().withoutAllergens.map(o => o.name)).toEqual(['kikiriki', 'mleko']);
  });

  it('puts several chosen values of a filter in the address', async () => {
    await setup({}, page([]));

    control('dishTypes').setValue([2, 5]);
    control('withoutAllergens').setValue([7]);
    component.submit();

    expect(navigate.mock.calls[0][1].queryParams).toEqual({
      q: null,
      minTime: null,
      maxTime: null,
      ...noLists,
      dishTypes: '2,5',
      withoutAllergens: '7',
      page: null,
    });
  });

  it('searches with the types and the allergens from the address', async () => {
    await setup({ mealTypes: '1', dishTypes: '2,5', dietTypes: '3', withoutAllergens: '8' }, page([]));

    expect(searchService.search).toHaveBeenCalledWith(
      { ...filters(''), mealTypes: [1], dishTypes: [2, 5], dietTypes: [3], withoutAllergens: [8] },
      0,
      12,
    );
    expect(control('dishTypes').value).toEqual([2, 5]);
    expect(text()).toContain('Nema recepata za izabrane filtere.');
  });

  it('ignores values from the address that are not ids', async () => {
    await setup({ dishTypes: '2,abc,-1,,2' }, page([]));

    expect(searchService.search).toHaveBeenCalledWith({ ...filters(''), dishTypes: [2] }, 0, 12);
  });

  it('removes only the chosen value and keeps the others', async () => {
    await setup({ dishTypes: '2,5', withoutAllergens: '7' }, page([]));

    expect(chips().map(chip => chip.textContent?.replace('×', '').trim())).toEqual([
      'Pita',
      'Sendvič',
      'bez: kikiriki',
    ]);

    chips()[0].click();
    expect(navigate.mock.calls[0][1]).toMatchObject({
      queryParamsHandling: 'merge',
      queryParams: { dishTypes: '5', page: null },
    });

    chips()[2].click();
    expect(navigate.mock.calls[1][1].queryParams).toEqual({ withoutAllergens: null, page: null });
  });

  it('returns all results after the last filter is removed', async () => {
    await setup({ dishTypes: '2' }, page([]));

    params.next(convertToParamMap({}));
    await fixture.whenStable();

    expect(searchService.search).toHaveBeenLastCalledWith(filters(''), 0, 12);
    expect(control('dishTypes').value).toEqual([]);
    expect(chips().length).toBe(0);
  });

  const clearButton = () =>
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.clear-filters');

  it('sends the name and all filters together in one request', async () => {
    await setup(
      { q: 'posni', maxTime: '30', mealTypes: '1', dishTypes: '5', dietTypes: '3', withoutAllergens: '7' },
      page([recipe(1, 'Posni sendvič')]),
    );

    expect(searchService.search).toHaveBeenCalledTimes(1);
    expect(searchService.search).toHaveBeenCalledWith(
      {
        name: 'posni',
        minTime: null,
        maxTime: 30,
        mealTypes: [1],
        dishTypes: [5],
        dietTypes: [3],
        withoutAllergens: [7],
      },
      0,
      12,
    );
  });

  it('removes all filters at once and keeps the name', async () => {
    await setup({ q: 'pita', maxTime: '30', dishTypes: '2', withoutAllergens: '7', page: '1' }, page([]));

    clearButton()?.click();

    expect(navigate.mock.calls[0][1].queryParams).toEqual({ q: 'pita' });
    expect(component.maxTime.value.value).toBeNull();
    expect(control('dishTypes').value).toEqual([]);
    expect(control('withoutAllergens').value).toEqual([]);
  });

  it('empties the filters that were entered but not searched with', async () => {
    await setup({}, page([]));
    control('dietTypes').setValue([3]);

    component.clearFilters();

    expect(control('dietTypes').value).toEqual([]);
    expect(component.hasFilters()).toBe(false);
  });

  it('shows the button only when there is a filter', async () => {
    await setup({ q: 'pita' }, page([]));
    expect(clearButton()).toBeNull();

    params.next(convertToParamMap({ q: 'pita', minTime: '10' }));
    await fixture.whenStable();
    expect(clearButton()).not.toBeNull();
  });
});
