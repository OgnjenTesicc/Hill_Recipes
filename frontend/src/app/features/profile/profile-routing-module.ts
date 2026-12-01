import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { ProfilePage } from './profile-page/profile-page';

const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    component: ProfilePage
  },
  {
    path: ':username',
    component: ProfilePage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ProfileRoutingModule {}