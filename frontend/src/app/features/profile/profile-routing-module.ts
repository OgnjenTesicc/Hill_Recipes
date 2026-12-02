import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { ProfilePage } from './profile-page/profile-page';
import { EditProfile } from './edit-profile/edit-profile';

const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    component: ProfilePage
  },
  {
    path: 'edit',
    component: EditProfile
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