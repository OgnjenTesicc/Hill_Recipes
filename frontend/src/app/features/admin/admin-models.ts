export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface TableQuery {
  page: number;
  size: number;
  sort: string;
  dir: 'asc' | 'desc';
  q: string;
}

export type RecipeTypeKind = 'MEAL' | 'DISH' | 'DIET';

export interface RecipeType {
  id: number;
  kind: RecipeTypeKind;
  name: string;
}

export interface IngredientCategory {
  id: number;
  name: string;
}

export interface AdminAllergen {
  id: number;
  name: string;
  description: string | null;
}

export type IngredientType = 'GENERIC' | 'BRANDED';

export interface AdminIngredient {
  id: number;
  name: string;
  categoryId: number;
  categoryName: string;
  unit: string;
  type: IngredientType;
  textColor: string | null;
  allergens: AdminAllergen[];
}
