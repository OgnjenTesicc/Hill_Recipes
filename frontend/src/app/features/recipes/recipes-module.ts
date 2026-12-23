import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';

import { MatStepperModule } from '@angular/material/stepper';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import { RecipesRoutingModule } from './recipes-routing-module';
import { SharedModule } from '../../shared/shared-module';
import { ReportButton } from '../../shared/report-button/report-button';
import { CreateRecipe } from './create-recipe/create-recipe';
import { RecipeDetails } from './recipe-details/recipe-details';

@NgModule({
  declarations: [CreateRecipe, RecipeDetails],
  imports: [
    CommonModule,
    RecipesRoutingModule,
    SharedModule,
    ReportButton,
    ReactiveFormsModule,
    MatStepperModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
})
export class RecipesModule {}
