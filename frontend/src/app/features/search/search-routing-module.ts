import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { IngredientSearchPage } from './ingredient-search-page/ingredient-search-page';
import { SearchPage } from './search-page/search-page';

const routes: Routes = [
  { path: '', component: SearchPage },
  { path: 'ingredients', component: IngredientSearchPage },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class SearchRoutingModule {}
