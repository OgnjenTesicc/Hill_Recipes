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
    getPreparable: vi.fn(),
  };

  async function create(): Promise<HTMLElement> {
    fixture = TestBed.createComponent(HomePage);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(async () => {
    homeService.getLatest.mockReturnValue(of([recipe(1, 'Palačinke')]));
    homeService.getPopular.mockReturnValue(of([recipe(2, 'Gulaš')]));
    homeService.getPreparable.mockReturnValue(
      of({
        pantryEmpty: false,
        recipes: [
          { recipe: recipe(3, 'Omlet'), missingIngredients: 0 },
          { recipe: recipe(4, 'Sirnica'), missingIngredients: 1 },
          { recipe: recipe(5, 'Pileća salata'), missingIngredients: 2 },
        ],
      })
    );

    await TestBed.configureTestingModule({
      imports: [HomeModule],
      providers: [provideRouter([]), { provide: HomeService, useValue: homeService }],
    }).compileComponents();
  });

  it('shows the hero heading', async () => {
    const el = await create();
    expect(el.querySelector('h1')?.textContent).toContain('Šta danas kuvamo?');
  });

  it('shows recipes in the latest and popular sections', async () => {
    const el = await create();
    expect(el.querySelectorAll('app-recipe-card').length).toBe(2);
    expect(el.textContent).toContain('Palačinke');
    expect(el.textContent).toContain('Gulaš');
  });

  it('shows how many ingredients are missing for each preparable recipe', async () => {
    const el = await create();
    const chips = Array.from(el.querySelectorAll('.status-chip')).map(c => c.textContent?.trim());
    expect(chips).toEqual(['Imate sve namirnice', 'Nedostaje 1 namirnica', 'Nedostaju 2 namirnice']);
  });

  it('shows a clear message when the pantry is empty', async () => {
    homeService.getPreparable.mockReturnValue(of({ pantryEmpty: true, recipes: [] }));
    const el = await create();
    expect(el.querySelector('.empty-pantry')?.textContent).toContain(
      'evidencija namirnica je prazna'
    );
  });

  it('shows a message when nothing can be prepared', async () => {
    homeService.getPreparable.mockReturnValue(of({ pantryEmpty: false, recipes: [] }));
    const el = await create();
    expect(el.textContent).toContain('ne može da se pripremi nijedan recept');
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
