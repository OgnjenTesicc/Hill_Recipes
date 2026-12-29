import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';

import { ProfileRoutingModule } from './profile-routing-module';
import { SharedModule } from '../../shared/shared-module';
import { ProfilePage } from './profile-page/profile-page';
import { EditProfile } from './edit-profile/edit-profile';
import { ChangePassword } from './change-password/change-password';
import { RecipeCard } from '../../shared/recipe-card/recipe-card';

@NgModule({
  declarations: [
    ProfilePage,
    EditProfile,
    ChangePassword
  ],
  imports: [
    CommonModule,
    ProfileRoutingModule,
    SharedModule,
    ReactiveFormsModule,
    RecipeCard
  ],
})
export class ProfileModule {}
