import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';

import { HomeModule } from '../home-module';
import { HomePage } from './home-page';
import { HomeService } from '../../../core/services/home';
import { RecipeSummary } from '../../../shared/models/recipe-summary';

const recipe = (id: number, title: string): RecipeSummary => ({
  id,
  title,
  description: 'Opis',
  preparationTime: 20,
  servings: 2,
  authorUsername: 'kuvar',
  recipeType: 'Pita',
  diet: 'Mrsno',
  averageRating: 4.5,
  ratingCount: 10,
  createdAt: '2026-11-30T10:00:00',
});

describe('HomePage', () => {
  let fixture: ComponentFixture<HomePage>;

  const homeService = {
    getLatest: vi.fn(),
    getPopular: vi.fn(),
  };

  async function create(): Promise<HTMLElement> {
    fixture = TestBed.createComponent(HomePage);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(async () => {
    homeService.getLatest.mockReturnValue(of([recipe(1, 'Palačinke')]));
    homeService.getPopular.mockReturnValue(of([recipe(2, 'Gulaš')]));

    await TestBed.configureTestingModule({
      imports: [HomeModule],
      providers: [provideRouter([]), { provide: HomeService, useValue: homeService }],
    }).compileComponents();
  });

  it('shows the hero heading', async () => {
    const el = await create();
    expect(el.querySelector('h1')?.textContent).toContain('Šta danas kuvamo?');
  });

  it('shows recipes in both sections', async () => {
    const el = await create();
    expect(el.querySelectorAll('app-recipe-card').length).toBe(2);
    expect(el.textContent).toContain('Palačinke');
    expect(el.textContent).toContain('Gulaš');
  });

  it('shows the rating with a decimal comma', async () => {
    const el = await create();
    expect(el.textContent).toContain('★ 4,5');
  });

  it('shows an error for a section that fails to load', async () => {
    homeService.getPopular.mockReturnValue(throwError(() => new Error('boom')));
    const el = await create();
    expect(el.textContent).toContain('Popularne recepte nije moguće učitati');
    expect(el.textContent).toContain('Palačinke');
  });

  it('opens the search page with the typed query', async () => {
    await create();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture.componentInstance.search('  gulaš ');
    expect(navigate).toHaveBeenCalledWith(['/search'], { queryParams: { q: 'gulaš' } });
  });
});
