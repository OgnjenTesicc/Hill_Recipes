import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { CategoryProposals } from './category-proposals/category-proposals';

const routes: Routes = [
  { path: '', component: CategoryProposals },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class CategoryProposalsRoutingModule {}
