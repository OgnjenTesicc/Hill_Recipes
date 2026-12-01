import { TestBed } from '@angular/core/testing';

import { HomeModule } from '../home-module';
import { HomePage } from './home-page';

describe('HomePage', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HomeModule] }).compileComponents();
  });

  it('shows the welcome heading', async () => {
    const fixture = TestBed.createComponent(HomePage);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('h1')?.textContent).toContain(
      'Hill Recipes'
    );
  });
});
