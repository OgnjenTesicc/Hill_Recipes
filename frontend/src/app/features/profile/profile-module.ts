import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { ProfileRoutingModule } from './profile-routing-module';
import { SharedModule } from '../../shared/shared-module';
import { ProfilePage } from './profile-page/profile-page';

@NgModule({
  declarations: [ProfilePage],
  imports: [CommonModule, ProfileRoutingModule, SharedModule],
})
export class ProfileModule {}
