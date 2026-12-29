import { TestBed } from '@angular/core/testing';

import { MapPage } from './map-page';

describe('MapPage', () => {
  it('shows the map with the tile source attribution', async () => {
    await TestBed.configureTestingModule({ declarations: [MapPage] }).compileComponents();
    const fixture = TestBed.createComponent(MapPage);
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('.map.leaflet-container')).not.toBeNull();
    expect(element.textContent).toContain('Esri');
  });
});
