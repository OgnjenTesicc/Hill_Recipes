import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';

import { SearchRoutingModule } from './search-routing-module';
import { SharedModule } from '../../shared/shared-module';
import { SearchPage } from './search-page/search-page';
import { RecipeCard } from '../../shared/recipe-card/recipe-card';

@NgModule({
  declarations: [SearchPage],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatSelectModule,
    SearchRoutingModule,
    SharedModule,
    RecipeCard,
  ],
})
export class SearchModule {}
