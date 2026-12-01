import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { RecipeCard } from './recipe-card';
import { RecipeSummary } from '../models/recipe-summary';

const recipe: RecipeSummary = {
  id: 7,
  title: 'Gulaš',
  description: 'Opis',
  preparationTime: 120,
  servings: 5,
  authorUsername: 'jelena',
  recipeType: 'Gulaš',
  diet: 'Mrsno',
  averageRating: 4.9,
  ratingCount: 51,
  createdAt: '2026-11-30T10:00:00',
};

describe('RecipeCard', () => {
  let component: RecipeCard;
  let fixture: ComponentFixture<RecipeCard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecipeCard],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(RecipeCard);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows title, author, time, tags and a rating with a decimal comma', async () => {
    fixture.componentRef.setInput('recipe', recipe);
    await fixture.whenStable();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Gulaš');
    expect(text).toContain('jelena · 120 min');
    expect(text).toContain('Mrsno');
    expect(text).toContain('★ 4,9');
  });

  it('links to the recipe page', async () => {
    fixture.componentRef.setInput('recipe', recipe);
    await fixture.whenStable();

    const link = (fixture.nativeElement as HTMLElement).querySelector('a.recipe-card');
    expect(link?.getAttribute('href')).toBe('/recipes/7');
  });
});
