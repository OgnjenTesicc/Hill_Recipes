import { TestBed } from '@angular/core/testing';
import { RecipeService } from './recipe';

describe('RecipeService', () => {

  let service: RecipeService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(RecipeService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should retrieve all recipes', () => {
    service.getAll().subscribe(recipes => {
      expect(recipes.length).toBe(2);
    });
  });

  it('should retrieve a recipe by id', () => {
    service.getById(1).subscribe(recipe => {
      expect(recipe?.id).toBe(1);
      expect(recipe?.title).toBe('Pasta Carbonara');
    });
  });

  it('should return undefined for a non-existing recipe', () => {
    service.getById(999).subscribe(recipe => {
      expect(recipe).toBeUndefined();
    });
  });
});