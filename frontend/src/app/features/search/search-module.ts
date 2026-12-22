import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';

import { SearchRoutingModule } from './search-routing-module';
import { SharedModule } from '../../shared/shared-module';
import { IngredientSearchPage } from './ingredient-search-page/ingredient-search-page';
import { SearchPage } from './search-page/search-page';
import { IngredientPicker } from '../../shared/ingredient-picker/ingredient-picker';
import { RecipeCard } from '../../shared/recipe-card/recipe-card';

@NgModule({
  declarations: [SearchPage, IngredientSearchPage],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatSelectModule,
    SearchRoutingModule,
    SharedModule,
    RecipeCard,
    IngredientPicker,
  ],
})
export class SearchModule {}
