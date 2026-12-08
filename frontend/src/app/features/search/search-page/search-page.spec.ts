import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';

import { SearchPage } from './search-page';
import { RecipeService } from '../../../core/services/recipe';
import { RecipeSearchService } from '../../../core/services/recipe-search';
import { RecipeCard } from '../../../shared/recipe-card/recipe-card';
import { RecipePageResponse, RecipeResponse } from '../../../shared/models/recipe';

describe('SearchPage', () => {
  let fixture: ComponentFixture<SearchPage>;
  let component: SearchPage;
  let params: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  let navigate: ReturnType<typeof vi.spyOn>;

  const searchService = { searchByName: vi.fn() };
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
    searchService.searchByName.mockReset();
    recipeService.getRecipeTypes.mockReset();
    recipeService.getRecipeImage.mockReset();

    searchService.searchByName.mockReturnValue(of(result));
    recipeService.getRecipeTypes.mockImplementation((kind: string) =>
      of(
        kind === 'DISH'
          ? [{ id: 2, kind: 'DISH', name: 'Pita' }]
          : [{ id: 3, kind: 'DIET', name: 'Vegetarijansko' }],
      ),
    );
    recipeService.getRecipeImage.mockReturnValue(of(new Blob(['x'])));
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);

    params = new BehaviorSubject(convertToParamMap(queryParams));

    await TestBed.configureTestingModule({
      declarations: [SearchPage],
      imports: [ReactiveFormsModule, RecipeCard],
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

  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';
  const cards = () => (fixture.nativeElement as HTMLElement).querySelectorAll('app-recipe-card');

  it('searches with the text from the address and shows the recipe cards', async () => {
    await setup({ q: 'pita' }, page([recipe(1, 'Pita sa sirom'), recipe(2, 'Pita od jabuka')]));

    expect(searchService.searchByName).toHaveBeenCalledWith('pita', 0, 12);
    expect(component.nameControl.value).toBe('pita');
    expect(cards().length).toBe(2);
    expect(text()).toContain('Pita sa sirom');
    expect(text()).toContain('Vegetarijansko');
    expect(text()).toContain('2 recepta pronađeno');
  });

  it('shows all recipes when the address has no text', async () => {
    await setup({}, page([recipe(1, 'Gulaš')]));

    expect(searchService.searchByName).toHaveBeenCalledWith('', 0, 12);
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
    expect(navigate.mock.calls[0][1].queryParams).toEqual({ q: 'pita', page: null });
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
    expect(navigate.mock.calls[0][1].queryParams).toEqual({ q: 'pita', page: null });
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

    expect(searchService.searchByName).toHaveBeenCalledWith('pita', 2, 12);
    expect(text()).toContain('Strana 3 od 3');
  });

  it('shows an error when the search fails', async () => {
    await setup({ q: 'pita' }, page([]));
    searchService.searchByName.mockReturnValue(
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
});
