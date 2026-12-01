import { TestBed } from '@angular/core/testing';
import { IngredientService } from './ingredient';

describe('IngredientService', () => {

  let service: IngredientService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(IngredientService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should retrieve all ingredients', () => {
    service.getAll().subscribe(ingredients => {
      expect(ingredients.length).toBe(4);
    });
  });

  it('should retrieve an ingredient by id', () => {
    service.getById(1).subscribe(ingredient => {
      expect(ingredient?.id).toBe(1);
      expect(ingredient?.name).toBe('Milk');
    });
  });

  it('should return undefined for a non-existing ingredient', () => {
    service.getById(999).subscribe(ingredient => {
      expect(ingredient).toBeUndefined();
    });
  });
});