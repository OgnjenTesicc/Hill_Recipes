import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { MapRoutingModule } from './map-routing-module';
import { SharedModule } from '../../shared/shared-module';
import { MapPage } from './map-page/map-page';

@NgModule({
  declarations: [MapPage],
  imports: [CommonModule, MapRoutingModule, SharedModule],
})
export class MapModule {}
