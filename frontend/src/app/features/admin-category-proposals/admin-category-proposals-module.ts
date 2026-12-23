import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';

import { AdminCategoryProposalsRoutingModule } from './admin-category-proposals-routing-module';
import { ProposalList } from './proposal-list/proposal-list';

@NgModule({
  declarations: [ProposalList],
  imports: [CommonModule, ReactiveFormsModule, AdminCategoryProposalsRoutingModule],
})
export class AdminCategoryProposalsModule {}
