import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';

import { AdminReportsRoutingModule } from './admin-reports-routing-module';
import { ReportDetails } from './report-details/report-details';
import { ReportList } from './report-list/report-list';

@NgModule({
  declarations: [ReportList, ReportDetails],
  imports: [CommonModule, ReactiveFormsModule, AdminReportsRoutingModule],
})
export class AdminReportsModule {}
