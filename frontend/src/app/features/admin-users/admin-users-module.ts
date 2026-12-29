import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogModule } from '@angular/material/dialog';

import { AdminUsersRoutingModule } from './admin-users-routing-module';
import { UserList } from './user-list/user-list';

@NgModule({
  declarations: [UserList],
  imports: [CommonModule, MatDialogModule, AdminUsersRoutingModule]
})
export class AdminUsersModule {}
