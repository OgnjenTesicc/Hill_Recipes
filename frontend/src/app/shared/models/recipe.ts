export interface Recipe {
  id: number;
  title: string;
  description: string;
  preparationTime: number;
  servings: number;
  difficulty?: string;
  imageUrl?: string;
  authorId?: number;
}

export type RecipeTypeKind = 'MEAL' | 'DISH' | 'DIET';

export interface RecipeType {
  id: number;
  kind: RecipeTypeKind;
  name: string;
}

export interface CreateRecipeRequest {
  name: string;
  mealTypeId: number;
  dishTypeId: number;
  dietTypeId: number;
  servings: number;
  preparationTime: number;
}

export interface RecipeResponse {
  id: number;
  name: string;
  authorUsername: string;
  mealTypeId: number;
  dishTypeId: number;
  dietTypeId: number;
  servings: number;
  preparationTime: number;
  mainImageUrl: string;
  authorRegion: string | null;
  createdAt: string;
}

export interface RecipePageResponse {
  content: RecipeResponse[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export interface RecipeDetailsResponse {
  id: number;
  name: string;
  authorUsername: string;
  mealType: string;
  dishType: string;
  dietType: string;
  servings: number;
  preparationTime: number;
  mainImageUrl: string;
  authorRegion: string | null;
  createdAt: string;
}