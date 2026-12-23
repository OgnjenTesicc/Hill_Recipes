import { inject, NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { NotificationSocketService } from './services/notification-socket';

@NgModule({
  declarations: [],
  imports: [CommonModule],
})
export class CoreModule {
  // Starts listening for notifications once the user is logged in.
  constructor() {
    inject(NotificationSocketService);
  }
}
