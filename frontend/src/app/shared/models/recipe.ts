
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

export type RecipeIngredientType = 'GENERIC' | 'BRANDED';

export interface RecipeAllergen {
  id: number;
  name: string;
  description: string | null;
}

export interface AvailableRecipeIngredient {
  id: number;
  name: string;
  categoryId: number;
  categoryName: string;
  unit: string;
  type: RecipeIngredientType;
  textColor: string | null;
  allergens: RecipeAllergen[];
}

export interface RecipeIngredientRequest {
  ingredientId: number;
  quantity: number | null;
}

export interface RecipeIngredientResponse {
  ingredientId: number;
  name: string;
  quantity: number | null;
  unit: string;
  type: RecipeIngredientType;
  textColor: string | null;
}

export type PreparationType =
  | 'BOILING'
  | 'BAKING'
  | 'FRYING'
  | 'STEWING'
  | 'GRILLING'
  | 'BREADING'
  | 'STEAMING'
  | 'NO_HEAT'
  | 'OTHER';

export interface RecipeStepRequest {
  title: string;
  description: string;
  preparationType: PreparationType;
  duration: number | null;
  images: File[];
}

export interface UpdateRecipeStepRequest extends RecipeStepRequest {
  id?: number;
  retainedImageIndexes: number[];
}

export interface RecipeStepResponse {
  id: number;
  stepOrder: number;
  title: string;
  description: string;
  preparationType: PreparationType;
  duration: number | null;
  imageUrls: string[];
}

export interface CreateRecipeRequest {
  name: string;
  mealTypeId: number;
  dishTypeId: number;
  dietTypeId: number;
  servings: number;
  preparationTime: number;
  ingredients?: RecipeIngredientRequest[];
  steps?: RecipeStepRequest[];
  originCountry?: string;
  originRegion?: string;
  originCity?: string;
  story?: string;
  videoUrl?: string;
}

export interface UpdateRecipeRequest extends CreateRecipeRequest {
  steps?: UpdateRecipeStepRequest[];
  retainedAdditionalImageIndexes: number[];
  retainUploadedVideo: boolean;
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

// A recipe compared with the ingredients that the user has.
export interface RecipeAnalysis {
  recipe: RecipeResponse;
  missingCount: number;
  missingIngredients: string[];
}

export interface RecipeAnalysisPage {
  content: RecipeAnalysis[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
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
  ingredients: RecipeIngredientResponse[];
  allergens: RecipeAllergen[];
  originCountry: string | null;
  originRegion: string | null;
  originCity: string | null;
  story: string | null;
  additionalImageUrls: string[];
  videoUrl: string | null;
  uploadedVideoUrl: string | null;
  steps?: RecipeStepResponse[];
  mealTypeId?: number;
  dishTypeId?: number;
  dietTypeId?: number;
}
