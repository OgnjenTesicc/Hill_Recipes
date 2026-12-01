import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { AdminHome } from './home/admin-home';
import { AdminListPage } from './list-page/admin-list-page';

const routes: Routes = [
  { path: '', component: AdminHome },
  { path: 'recipe-types', component: AdminListPage, data: { resource: 'recipe-types' } },
  { path: 'ingredient-categories', component: AdminListPage, data: { resource: 'ingredient-categories' } },
  { path: 'allergens', component: AdminListPage, data: { resource: 'allergens' } },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class AdminRoutingModule {}
