import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { AdminHome } from './home/admin-home';

const routes: Routes = [
  { path: '', component: AdminHome },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class AdminRoutingModule {}
