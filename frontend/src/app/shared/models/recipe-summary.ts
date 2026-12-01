import { Recipe } from './recipe';

export interface RecipeSummary extends Recipe {
  authorUsername: string;
  recipeType: string;
  diet: string;
  averageRating: number | null;
  ratingCount: number;
  createdAt: string;
}

export interface PreparableRecipe {
  recipe: RecipeSummary;
  missingIngredients: number;
}

export interface PreparableRecipes {
  pantryEmpty: boolean;
  recipes: PreparableRecipe[];
}
