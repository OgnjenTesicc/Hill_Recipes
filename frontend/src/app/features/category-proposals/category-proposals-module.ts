import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';

import { CategoryProposalsRoutingModule } from './category-proposals-routing-module';
import { SharedModule } from '../../shared/shared-module';
import { CategoryProposals } from './category-proposals/category-proposals';

@NgModule({
  declarations: [CategoryProposals],
  imports: [CommonModule, ReactiveFormsModule, CategoryProposalsRoutingModule, SharedModule],
})
export class CategoryProposalsModule {}
