import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';

import { IngredientPicker } from './ingredient-picker';
import { RecipeService } from '../../core/services/recipe';
import { AvailableRecipeIngredient } from '../models/recipe';

describe('IngredientPicker', () => {
  let component: IngredientPicker;
  let fixture: ComponentFixture<IngredientPicker>;

  const ingredient = (id: number, name: string): AvailableRecipeIngredient => ({
    id,
    name,
    categoryId: 1,
    categoryName: 'povrće',
    unit: 'g',
    type: 'GENERIC',
    textColor: null,
    allergens: [],
  });

  const setup = async (result: Observable<AvailableRecipeIngredient[]>) => {
    await TestBed.configureTestingModule({
      imports: [IngredientPicker],
      providers: [{ provide: RecipeService, useValue: { getAvailableIngredients: () => result } }],
    }).compileComponents();

    fixture = TestBed.createComponent(IngredientPicker);
    component = fixture.componentInstance;
    await fixture.whenStable();
  };

  const ingredients = [ingredient(1, 'beli luk'), ingredient(2, 'crni luk'), ingredient(3, 'Šargarepa')];
  const element = () => fixture.nativeElement as HTMLElement;
  const shown = () => component.filteredIngredients().map(i => i.name);
  const chips = () => [...element().querySelectorAll('mat-chip-row')];

  it('offers all ingredients from the server', async () => {
    await setup(of(ingredients));

    expect(shown()).toEqual(['beli luk', 'crni luk', 'Šargarepa']);
  });

  it('filters the list by name in any letter case', async () => {
    await setup(of(ingredients));

    component.searchControl.setValue('LUK');
    expect(shown()).toEqual(['beli luk', 'crni luk']);

    component.searchControl.setValue(' šar ');
    expect(shown()).toEqual(['Šargarepa']);
  });

  it('adds the option chosen from the open list and empties the field', async () => {
    await setup(of(ingredients));
    const input = element().querySelector('input') as HTMLInputElement;

    input.dispatchEvent(new Event('focusin'));
    input.value = 'crni';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    const options = document.querySelectorAll<HTMLElement>('mat-option');
    expect(options.length).toBe(1);
    options[0].click();
    await fixture.whenStable();

    expect(component.selectedIds()).toEqual([2]);
    expect(input.value).toBe('');
    expect(chips()[0].textContent).toContain('crni luk');
  });

  it('keeps several chosen ingredients and does not offer them again', async () => {
    await setup(of(ingredients));

    component.addIngredient(ingredients[2]);
    component.addIngredient(ingredients[0]);
    component.addIngredient(ingredients[0]);
    await fixture.whenStable();

    expect(component.selectedIds()).toEqual([3, 1]);
    expect(chips().length).toBe(2);
    expect(shown()).toEqual(['crni luk']);
  });

  it('removes a chosen ingredient and offers it again', async () => {
    await setup(of(ingredients));
    component.addIngredient(ingredients[0]);
    component.addIngredient(ingredients[1]);
    await fixture.whenStable();

    chips()[0].querySelector('button')?.click();
    await fixture.whenStable();

    expect(component.selectedIds()).toEqual([2]);
    expect(shown()).toEqual(['beli luk', 'Šargarepa']);
  });

  it('shows a message when the ingredients cannot be loaded', async () => {
    await setup(throwError(() => new HttpErrorResponse({ status: 500 })));
    expect(element().textContent).toContain('Namirnice nije moguće učitati.');
  });

  it('tells a guest that login is needed', async () => {
    await setup(throwError(() => new HttpErrorResponse({ status: 401 })));
    expect(element().textContent).toContain('samo prijavljeni korisnici');
  });
});
