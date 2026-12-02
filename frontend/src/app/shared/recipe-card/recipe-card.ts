import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { RecipeSummary } from '../models/recipe-summary';

const IMAGE_COLORS = ['#F3DDC3', '#EBDDCB', '#F6D9C7', '#E6EDD6'];

// Shown when the card is used without a recipe (e.g. on the shared-test page).
const SAMPLE: RecipeSummary = {
  id: 0,
  title: 'Domaća pita sa sirom',
  description: '',
  preparationTime: 45,
  servings: 6,
  authorUsername: 'marija',
  recipeType: 'Pita',
  diet: 'Mrsno',
  averageRating: 4.6,
  ratingCount: 10,
  createdAt: '',
};

@Component({
  imports: [RouterLink],
  selector: 'app-recipe-card',
  styleUrl: './recipe-card.css',
  templateUrl: './recipe-card.html',
})
export class RecipeCard {
  readonly recipe = input<RecipeSummary | null>(null);

  protected readonly shown = computed(() => this.recipe() ?? SAMPLE);

  protected readonly imageColor = computed(() => IMAGE_COLORS[this.shown().id % IMAGE_COLORS.length]);

  // Serbian decimal comma, e.g. 4,6
  protected readonly rating = computed(() => {
    const value = this.shown().averageRating;
    return value === null ? '' : value.toFixed(1).replace('.', ',');
  });
}
