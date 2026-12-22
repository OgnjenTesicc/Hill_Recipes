import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';

import { IngredientSearchPage } from './ingredient-search-page';
import { RecipeService } from '../../../core/services/recipe';
import { IngredientPicker } from '../../../shared/ingredient-picker/ingredient-picker';

describe('IngredientSearchPage', () => {
  let fixture: ComponentFixture<IngredientSearchPage>;
  let component: IngredientSearchPage;
  const router = { navigate: vi.fn() };

  const setup = async (queryParams: Record<string, string>) => {
    router.navigate.mockReset();
    const params = new BehaviorSubject(convertToParamMap(queryParams));
    const ingredients = [
      { id: 3, name: 'jaja' },
      { id: 8, name: 'mleko' },
    ];

    await TestBed.configureTestingModule({
      declarations: [IngredientSearchPage],
      imports: [IngredientPicker],
      providers: [
        { provide: Router, useValue: router },
        { provide: ActivatedRoute, useValue: { queryParamMap: params } },
        { provide: RecipeService, useValue: { getAvailableIngredients: () => of(ingredients) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(IngredientSearchPage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  };

  const element = () => fixture.nativeElement as HTMLElement;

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

  it('shows a message when nothing is chosen', async () => {
    await setup({});

    expect(element().textContent).toContain('Još niste izabrali nijednu namirnicu.');
  });

  it('keeps the choice in the address when an ingredient is removed', async () => {
    await setup({ ingredients: '3,8' });

    element().querySelector<HTMLButtonElement>('mat-chip-row button')?.click();

    expect(router.navigate).toHaveBeenCalledWith(
      [],
      expect.objectContaining({ queryParams: { ingredients: '8' }, replaceUrl: true }),
    );
  });

  it('removes the parameter when no ingredient is left', async () => {
    await setup({ ingredients: '3' });

    component.onSelectionChange([]);

    expect(router.navigate.mock.calls[0][1].queryParams).toEqual({ ingredients: null });
  });
});
