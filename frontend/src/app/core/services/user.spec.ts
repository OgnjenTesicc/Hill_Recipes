import { TestBed } from '@angular/core/testing';
import { UserService } from './user';

describe('UserService', () => {

  let service: UserService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(UserService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should retrieve all users', () => {
    service.getAll().subscribe(users => {
      expect(users.length).toBe(2);
    });
  });

  it('should retrieve a user by id', () => {
    service.getById(1).subscribe(user => {
      expect(user?.id).toBe(1);
      expect(user?.username).toBe('test_korisnik');
    });
  });

  it('should return undefined for a non-existing user', () => {
    service.getById(999).subscribe(user => {
      expect(user).toBeUndefined();
    });
  });
});