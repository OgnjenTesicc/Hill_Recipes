import { Component, computed, inject, model, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

import { RecipeService } from '../../core/services/recipe';
import { AvailableRecipeIngredient } from '../models/recipe';

// Choice of ingredients from the list of the server. The text in the field
// filters the list by name. The page gets the chosen ids through selectedIds.
@Component({
  imports: [
    ReactiveFormsModule,
    MatAutocompleteModule,
    MatChipsModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  selector: 'app-ingredient-picker',
  styleUrl: './ingredient-picker.css',
  templateUrl: './ingredient-picker.html',
})
export class IngredientPicker {
  private recipeService = inject(RecipeService);

  readonly selectedIds = model<number[]>([]);

  readonly searchControl = new FormControl('', { nonNullable: true });
  private readonly searchText = toSignal(this.searchControl.valueChanges, { initialValue: '' });

  private readonly ingredients = signal<AvailableRecipeIngredient[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  readonly filteredIngredients = computed(() => {
    const text = this.searchText().trim().toLowerCase();
    return this.ingredients().filter(
      ingredient =>
        ingredient.name.toLowerCase().includes(text) && !this.selectedIds().includes(ingredient.id),
    );
  });

  // In the order in which they were chosen.
  readonly selectedIngredients = computed(() =>
    this.selectedIds()
      .map(id => this.ingredients().find(ingredient => ingredient.id === id))
      .filter(ingredient => ingredient !== undefined),
  );

  constructor() {
    this.recipeService
      .getAvailableIngredients()
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: ingredients => {
          this.ingredients.set(ingredients);
          this.loading.set(false);
        },
        error: (err: HttpErrorResponse) => {
          this.error.set(
            err.status === 401
              ? 'Namirnice mogu da biraju samo prijavljeni korisnici.'
              : 'Namirnice nije moguće učitati. Pokušajte ponovo.',
          );
          this.loading.set(false);
        },
      });
  }

  addIngredient(ingredient: AvailableRecipeIngredient): void {
    // The field holds the chosen option at this moment, so it is emptied for the next search.
    this.searchControl.setValue('');

    if (!this.selectedIds().includes(ingredient.id)) {
      this.selectedIds.update(ids => [...ids, ingredient.id]);
    }
  }

  removeIngredient(id: number): void {
    this.selectedIds.update(ids => ids.filter(selected => selected !== id));
  }
}
