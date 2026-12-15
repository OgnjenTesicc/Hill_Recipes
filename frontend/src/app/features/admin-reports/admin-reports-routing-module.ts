import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { ReportDetails } from './report-details/report-details';
import { ReportList } from './report-list/report-list';

const routes: Routes = [
  { path: '', component: ReportList },
  { path: ':id', component: ReportDetails },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class AdminReportsRoutingModule {}
