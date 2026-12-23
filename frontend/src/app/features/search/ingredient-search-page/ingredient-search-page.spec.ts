import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';

import { IngredientSearchPage } from './ingredient-search-page';
import { RecipeService } from '../../../core/services/recipe';
import { RecipeSearchService } from '../../../core/services/recipe-search';
import { IngredientPicker } from '../../../shared/ingredient-picker/ingredient-picker';
import { RecipeCard } from '../../../shared/recipe-card/recipe-card';
import { RecipeAnalysis, RecipeAnalysisPage } from '../../../shared/models/recipe';

describe('IngredientSearchPage', () => {
  let fixture: ComponentFixture<IngredientSearchPage>;
  let component: IngredientSearchPage;
  let params: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  let navigate: ReturnType<typeof vi.spyOn>;

  const searchService = { analyze: vi.fn() };
  const recipeService = {
    getAvailableIngredients: vi.fn(),
    getRecipeTypes: vi.fn(),
    getRecipeImage: vi.fn(),
  };

  const item = (id: number, name: string, missingIngredients: string[] = []): RecipeAnalysis => ({
    recipe: {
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
    },
    missingCount: missingIngredients.length,
    missingIngredients,
  });

  const page = (content: RecipeAnalysis[], over: Partial<RecipeAnalysisPage> = {}): RecipeAnalysisPage => ({
    content,
    page: 0,
    size: 12,
    totalElements: content.length,
    totalPages: content.length ? 1 : 0,
    ...over,
  });

  const setup = async (queryParams: Record<string, string>, result = page([])) => {
    searchService.analyze.mockReset().mockReturnValue(of(result));
    recipeService.getAvailableIngredients.mockReset().mockReturnValue(
      of([
        { id: 3, name: 'jaja' },
        { id: 8, name: 'mleko' },
      ]),
    );
    recipeService.getRecipeTypes
      .mockReset()
      .mockImplementation((kind: string) =>
        of(kind === 'DISH' ? [{ id: 2, name: 'Pita' }] : [{ id: 3, name: 'Posno' }]),
      );
    recipeService.getRecipeImage.mockReset().mockReturnValue(of(new Blob(['x'])));
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);

    params = new BehaviorSubject(convertToParamMap(queryParams));

    await TestBed.configureTestingModule({
      declarations: [IngredientSearchPage],
      imports: [ReactiveFormsModule, IngredientPicker, RecipeCard],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { queryParamMap: params.asObservable() } },
        { provide: RecipeSearchService, useValue: searchService },
        { provide: RecipeService, useValue: recipeService },
      ],
    }).compileComponents();

    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    fixture = TestBed.createComponent(IngredientSearchPage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  };

  afterEach(() => vi.restoreAllMocks());

  const element = () => fixture.nativeElement as HTMLElement;
  const text = () => element().textContent ?? '';

  it('shows the ingredients from the address as chosen', async () => {
    await setup({ ingredients: '8,3' });

    const chips = [...element().querySelectorAll('mat-chip-row')].map(chip => chip.textContent);
    expect(chips.length).toBe(2);
    expect(chips[0]).toContain('mleko');
    expect(chips[1]).toContain('jaja');
  });

  it('ignores values from the address that are not ids', async () => {
    await setup({ ingredients: '3,abc,-1,,3' });

    expect(component.selectedIds()).toEqual([3]);
  });

  it('does not ask for the analysis when nothing is chosen', async () => {
    await setup({});

    expect(searchService.analyze).not.toHaveBeenCalled();
    expect(text()).toContain('Još niste izabrali nijednu namirnicu.');
  });

  it('keeps the choice in the address when an ingredient is removed', async () => {
    await setup({ ingredients: '3,8' });

    element().querySelector<HTMLButtonElement>('mat-chip-row button')?.click();

    expect(navigate).toHaveBeenCalledWith(
      [],
      expect.objectContaining({ queryParams: { ingredients: '8', page: null }, replaceUrl: true }),
    );
  });

  it('removes the parameter when no ingredient is left', async () => {
    await setup({ ingredients: '3' });

    component.onSelectionChange([]);

    expect(navigate.mock.calls[0][1].queryParams).toEqual({ ingredients: null, page: null });
  });

  it('allows two missing ingredients by default', async () => {
    await setup({ ingredients: '3,8' });

    expect(searchService.analyze).toHaveBeenCalledWith([3, 8], 2, 0, 12);
    expect(component.maxMissingControl.value).toBe(2);
  });

  it('uses the limit and the page from the address', async () => {
    await setup({ ingredients: '3', maxMissing: '0', page: '1' });

    expect(searchService.analyze).toHaveBeenCalledWith([3], 0, 1, 12);
    expect(component.maxMissingControl.value).toBe(0);
  });

  it('divides the recipes into the ready ones and the ones that lack ingredients', async () => {
    await setup(
      { ingredients: '3,8' },
      page([item(1, 'Omlet'), item(2, 'Palačinke', ['brašno']), item(3, 'Torta', ['brašno', 'šećer'])]),
    );

    const ready = element().querySelector('.ready-recipes')?.textContent;
    const incomplete = element().querySelector('.incomplete-recipes')?.textContent;

    expect(ready).toContain('Može odmah');
    expect(ready).toContain('Omlet');
    expect(ready).not.toContain('Palačinke');
    expect(incomplete).toContain('Palačinke');
    expect(incomplete).toContain('Nedostaje 1 namirnica: brašno');
    expect(incomplete).toContain('Nedostaju 2 namirnice: brašno, šećer');
  });

  it('changes the results at once when the limit is changed', async () => {
    await setup({ ingredients: '3' });
    const input = element().querySelector('#max-missing') as HTMLInputElement;

    input.value = '1';
    input.dispatchEvent(new Event('input'));
    expect(navigate.mock.calls[0][1].queryParams).toEqual({ maxMissing: 1, page: null });

    params.next(convertToParamMap({ ingredients: '3', maxMissing: '1' }));
    expect(searchService.analyze).toHaveBeenLastCalledWith([3], 1, 0, 12);
  });

  it('does not search with a limit that is not valid', async () => {
    await setup({ ingredients: '3' });

    for (const value of [null, -1, 1.5, 51]) {
      component.maxMissingControl.setValue(value);
    }
    fixture.changeDetectorRef.markForCheck();
    await fixture.whenStable();

    expect(navigate).not.toHaveBeenCalled();
    expect(text()).toContain('Unesite ceo broj od 0 do 50.');
  });

  it('shows a message when no recipe is found', async () => {
    await setup({ ingredients: '3' });

    expect(text()).toContain('Nema recepata za izabrane namirnice.');
  });

  it('still shows a recipe when its image cannot be loaded', async () => {
    await setup({}, page([item(1, 'Omlet')]));
    recipeService.getRecipeImage.mockReturnValue(throwError(() => new Error('fail')));

    params.next(convertToParamMap({ ingredients: '3' }));
    await fixture.whenStable();

    expect(element().querySelectorAll('app-recipe-card').length).toBe(1);
  });

  it('shows an error and works again after the next change', async () => {
    await setup({}, page([item(1, 'Omlet')]));
    searchService.analyze.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 500 })));

    params.next(convertToParamMap({ ingredients: '3' }));
    await fixture.whenStable();
    expect(text()).toContain('Došlo je do greške pri pretrazi.');

    params.next(convertToParamMap({ ingredients: '3,8' }));
    await fixture.whenStable();
    expect(text()).toContain('Omlet');
  });

  it('goes to the next page', async () => {
    await setup({ ingredients: '3' }, page([item(1, 'Omlet')], { totalPages: 2, totalElements: 13 }));
    expect(text()).toContain('Strana 1 od 2');

    component.goToPage(1);

    expect(navigate.mock.calls[0][1].queryParams).toEqual({ page: 1 });
  });

  it('writes the number of missing ingredients in correct Serbian', async () => {
    await setup({});

    expect(component.missingText(1)).toBe('Nedostaje 1 namirnica');
    expect(component.missingText(3)).toBe('Nedostaju 3 namirnice');
    expect(component.missingText(5)).toBe('Nedostaje 5 namirnica');
    expect(component.missingText(12)).toBe('Nedostaje 12 namirnica');
    expect(component.missingText(22)).toBe('Nedostaju 22 namirnice');
  });
});
