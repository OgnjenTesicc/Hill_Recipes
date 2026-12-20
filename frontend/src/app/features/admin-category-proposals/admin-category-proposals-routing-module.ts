import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { ProposalList } from './proposal-list/proposal-list';

const routes: Routes = [{ path: '', component: ProposalList }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class AdminCategoryProposalsRoutingModule {}
