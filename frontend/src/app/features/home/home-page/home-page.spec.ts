import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { HomeModule } from '../home-module';
import { HomePage } from './home-page';

describe('HomePage', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomeModule],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('shows the hero heading', async () => {
    const fixture = TestBed.createComponent(HomePage);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('h1')?.textContent).toContain(
      'Šta danas kuvamo?'
    );
  });

  it('opens the search page with the typed query', async () => {
    const fixture = TestBed.createComponent(HomePage);
    await fixture.whenStable();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    fixture.componentInstance.search('  gulaš ');

    expect(navigate).toHaveBeenCalledWith(['/search'], { queryParams: { q: 'gulaš' } });
  });
});
