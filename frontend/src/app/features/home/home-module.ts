import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

import { HomeRoutingModule } from './home-routing-module';
import { SharedModule } from '../../shared/shared-module';
import { RecipeCard } from '../../shared/recipe-card/recipe-card';
import { HomePage } from './home-page/home-page';

@NgModule({
  declarations: [HomePage],
  imports: [CommonModule, RouterModule, HomeRoutingModule, SharedModule, RecipeCard],
})
export class HomeModule {}
