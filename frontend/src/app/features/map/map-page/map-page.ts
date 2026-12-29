import { AfterViewInit, Component, ElementRef, OnDestroy, viewChild } from '@angular/core';
import { Map, map, tileLayer } from 'leaflet';

@Component({
  selector: 'app-map-page',
  standalone: false,
  templateUrl: './map-page.html',
  styleUrl: './map-page.css',
})
export class MapPage implements AfterViewInit, OnDestroy {
  private readonly container = viewChild.required<ElementRef<HTMLElement>>('mapContainer');
  private map?: Map;

  // The map needs the element to exist, so it is created after the view.
  ngAfterViewInit(): void {
    this.map = map(this.container().nativeElement).setView([45.2517, 19.8369], 13);

    // Not the OpenStreetMap tiles: they draw a state border around Kosovo and Metohija.
    tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 19,
        attribution: 'Tiles &copy; Esri',
      },
    ).addTo(this.map);
  }

  ngOnDestroy(): void {
    this.map?.remove();
  }
}
