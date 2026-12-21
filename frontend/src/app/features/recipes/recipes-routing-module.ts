import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { CreateRecipe } from './create-recipe/create-recipe';
import { RecipeDetails } from './recipe-details/recipe-details';

const routes: Routes = [
  {
    path: 'new',
    component: CreateRecipe
  },
  {
    path: ':id/edit',
    component: CreateRecipe
  },
  {
    path: ':id',
    component: RecipeDetails
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class RecipesRoutingModule {}
