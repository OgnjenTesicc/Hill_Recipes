import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ProfileModule } from '../profile-module';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { EditProfile } from './edit-profile';
import { ProfileService } from '../../../core/services/profile';
import { Profile } from '../../../shared/models/profile';

describe('EditProfile', () => {

  let component: EditProfile;
  let fixture: ComponentFixture<EditProfile>;

  const mockProfile: Profile = {
    id: 1,
    username: 'testuser',
    profileImageUrl: null,
    region: 'Serbia',
    biography: 'I love cooking.',
    publishedRecipeCount: 0
  };

  const profileServiceMock = {
    getMyProfile: vi.fn(),
    getProfileImage: vi.fn(),
    updateProfile: vi.fn()
  };

  const routerMock = {
    navigate: vi.fn()
  };

  beforeEach(async () => {

    vi.resetAllMocks();

    profileServiceMock.getMyProfile.mockReturnValue(of(mockProfile));
    profileServiceMock.updateProfile.mockReturnValue(of(mockProfile));

    vi.spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:test-image');

    vi.spyOn(URL, 'revokeObjectURL')
      .mockImplementation(() => undefined);

    await TestBed.configureTestingModule({
      imports: [ProfileModule],
      providers: [
        {
          provide: ProfileService,
          useValue: profileServiceMock
        },
        {
          provide: Router,
          useValue: routerMock
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(EditProfile);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
    vi.restoreAllMocks();
  });

  function selectFile(file: File): void {

    component.onFileSelected({
      target: {
        files: [file],
        value: ''
      }
    } as unknown as Event);
  }

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should load existing profile data', () => {

    expect(component.form.getRawValue()).toEqual({
      username: 'testuser',
      region: 'Serbia',
      biography: 'I love cooking.'
    });

    expect(component.loading()).toBe(false);
  });

  it('should disable the username field', () => {

    expect(component.form.controls.username.disabled)
      .toBe(true);

    const input = fixture.nativeElement.querySelector('#username');

    expect(input.disabled).toBe(true);
  });

  it('should reject a region longer than 255 characters', () => {

    component.form.controls.region.setValue('a'.repeat(256));

    expect(component.form.controls.region.hasError('maxlength'))
      .toBe(true);

    expect(component.form.invalid).toBe(true);
  });

  it('should reject a biography longer than 1000 characters', () => {

    component.form.controls.biography.setValue('a'.repeat(1001));

    expect(component.form.controls.biography.hasError('maxlength'))
      .toBe(true);

    expect(component.form.invalid).toBe(true);
  });

  it('should allow an empty biography', () => {

    component.form.controls.biography.setValue('');

    expect(component.form.controls.biography.valid).toBe(true);
  });

  it('should select and preview a valid image', () => {

    const image = new File(
      ['image content'],
      'profile.png',
      { type: 'image/png' }
    );

    selectFile(image);

    expect(component.imageError()).toBe('');
    expect(component.selectedFileName()).toBe('profile.png');
    expect(component.imageUrl()).toBe('blob:test-image');

    expect(URL.createObjectURL).toHaveBeenCalledWith(image);
  });

  it('should reject an unsupported file type', () => {

    const file = new File(
      ['text content'],
      'invalid.txt',
      { type: 'text/plain' }
    );

    selectFile(file);

    expect(component.imageError())
      .toBe('Dozvoljeni formati su JPG i PNG.');

    expect(component.imageUrl()).toBeNull();
  });

  it('should reject an oversized image', () => {

    const image = new File(
      [new Uint8Array(5 * 1024 * 1024 + 1)],
      'large.png',
      { type: 'image/png' }
    );

    selectFile(image);

    expect(component.imageError())
      .toBe('Slika ne sme biti veća od 5 MB.');
  });

  it('should reject an empty image', () => {

    const image = new File(
      [],
      'empty.png',
      { type: 'image/png' }
    );

    selectFile(image);

    expect(component.imageError())
      .toBe('Izabrani fajl je prazan.');
  });

  it('should accept an image using drag and drop', () => {

    const image = new File(
      ['image content'],
      'dropped.jpg',
      { type: 'image/jpeg' }
    );

    const event = {
      preventDefault: vi.fn(),
      dataTransfer: {
        files: [image]
      }
    } as unknown as DragEvent;

    component.onDrop(event);

    expect(event.preventDefault).toHaveBeenCalled();
    expect(component.selectedFileName()).toBe('dropped.jpg');
    expect(component.imageUrl()).toBe('blob:test-image');
    expect(component.dragging()).toBe(false);
  });

  it('should update profile without selecting a new image', () => {

    component.form.patchValue({
      region: 'Vojvodina',
      biography: 'New biography'
    });

    component.saveProfile();

    expect(profileServiceMock.updateProfile)
      .toHaveBeenCalledWith(
        'Vojvodina',
        'New biography',
        undefined
      );

    expect(routerMock.navigate)
      .toHaveBeenCalledWith(['/profile']);
  });

  it('should update profile with a selected image', () => {

    const image = new File(
      ['image content'],
      'profile.png',
      { type: 'image/png' }
    );

    selectFile(image);

    component.saveProfile();

    expect(profileServiceMock.updateProfile)
      .toHaveBeenCalledWith(
        'Serbia',
        'I love cooking.',
        image
      );

    expect(routerMock.navigate)
      .toHaveBeenCalledWith(['/profile']);
  });

  it('should not submit an invalid form', () => {

    component.form.controls.region.setValue('a'.repeat(256));

    component.saveProfile();

    expect(profileServiceMock.updateProfile)
      .not.toHaveBeenCalled();
  });

  it('should not submit when image validation fails', () => {

    const file = new File(
      ['invalid content'],
      'invalid.txt',
      { type: 'text/plain' }
    );

    selectFile(file);

    component.saveProfile();

    expect(profileServiceMock.updateProfile)
      .not.toHaveBeenCalled();
  });

  it('should display a backend error when saving fails', () => {

    profileServiceMock.updateProfile.mockReturnValue(
      throwError(() => ({
        status: 400,
        error: 'Invalid image content'
      }))
    );

    component.saveProfile();

    expect(component.error()).toBe('Invalid image content');
    expect(component.saving()).toBe(false);

    expect(routerMock.navigate).not.toHaveBeenCalled();
  });

  it('should cancel editing without saving changes', () => {

    component.form.controls.biography.setValue('Unsaved biography');

    component.cancel();

    expect(profileServiceMock.updateProfile)
      .not.toHaveBeenCalled();

    expect(routerMock.navigate)
      .toHaveBeenCalledWith(['/profile']);
  });

  it('should release the preview URL when destroyed', () => {

    const image = new File(
      ['image content'],
      'profile.png',
      { type: 'image/png' }
    );

    selectFile(image);

    fixture.destroy();

    expect(URL.revokeObjectURL)
      .toHaveBeenCalledWith('blob:test-image');
  });
});