import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { MyReports } from './my-reports/my-reports';

const routes: Routes = [
  { path: '', component: MyReports },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ReportsRoutingModule {}
