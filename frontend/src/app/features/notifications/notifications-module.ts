import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { NotificationsRoutingModule } from './notifications-routing-module';
import { SharedModule } from '../../shared/shared-module';
import { NotificationList } from './notification-list/notification-list';

@NgModule({
  declarations: [NotificationList],
  imports: [CommonModule, NotificationsRoutingModule, SharedModule],
})
export class NotificationsModule {}
