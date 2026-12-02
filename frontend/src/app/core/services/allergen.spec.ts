import { TestBed } from '@angular/core/testing';
import { AllergenService } from './allergen';

describe('AllergenService', () => {

  let service: AllergenService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AllergenService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should retrieve all allergens', () => {
    service.getAll().subscribe(allergens => {
      expect(allergens.length).toBe(3);
    });
  });

  it('should retrieve an allergen by id', () => {
    service.getById(1).subscribe(allergen => {
      expect(allergen?.id).toBe(1);
      expect(allergen?.name).toBe('Milk');
    });
  });

  it('should return undefined for a non-existing allergen', () => {
    service.getById(999).subscribe(allergen => {
      expect(allergen).toBeUndefined();
    });
  });
});