import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { ReportsRoutingModule } from './reports-routing-module';
import { SharedModule } from '../../shared/shared-module';
import { MyReports } from './my-reports/my-reports';

@NgModule({
  declarations: [MyReports],
  imports: [CommonModule, ReportsRoutingModule, SharedModule],
})
export class ReportsModule {}
