import { Component, DestroyRef, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { ProfileService } from '../../../core/services/profile';

@Component({
  // eslint-disable-next-line @angular-eslint/prefer-standalone
  standalone: false,
  selector: 'app-edit-profile',
  templateUrl: './edit-profile.html',
  styleUrl: './edit-profile.css',
})
export class EditProfile {

  private profileService = inject(ProfileService);
  private formBuilder = inject(FormBuilder);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  private readonly maxFileSize = 5 * 1024 * 1024;
  private readonly allowedTypes = ['image/jpeg', 'image/png'];

  private selectedImage: File | undefined;

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly imageError = signal('');
  readonly imageUrl = signal<string | null>(null);
  readonly dragging = signal(false);
  readonly selectedFileName = signal('');

  readonly form = this.formBuilder.nonNullable.group({
    username: [{ value: '', disabled: true }],
    region: ['', Validators.maxLength(255)],
    biography: ['', Validators.maxLength(1000)]
  });

  constructor() {

    this.destroyRef.onDestroy(() => {
      this.clearImage();
    });

    this.loadProfile();
  }

  private loadProfile(): void {

    this.profileService.getMyProfile()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: profile => {

          this.form.patchValue({
            username: profile.username,
            region: profile.region ?? '',
            biography: profile.biography ?? ''
          });

          if (profile.profileImageUrl) {
            this.loadProfileImage(profile.username);
          } else {
            this.loading.set(false);
          }
        },
        error: () => {
          this.error.set('Došlo je do greške pri učitavanju profila.');
          this.loading.set(false);
        }
      });
  }

  private loadProfileImage(username: string): void {

    this.profileService.getProfileImage(username)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: image => {
          this.setImage(image);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
        }
      });
  }

  onFileSelected(event: Event): void {

    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (file) {
      this.selectImage(file);
    }

    input.value = '';
  }

  onDragOver(event: DragEvent): void {

    event.preventDefault();

    if (!this.saving()) {
      this.dragging.set(true);
    }
  }

  onDragLeave(event: DragEvent): void {

    event.preventDefault();
    this.dragging.set(false);
  }

  onDrop(event: DragEvent): void {

    event.preventDefault();
    this.dragging.set(false);

    const file = event.dataTransfer?.files[0];

    if (file && !this.saving()) {
      this.selectImage(file);
    }
  }

  private selectImage(file: File): void {

    if (this.saving()) {
      return;
    }

    this.imageError.set('');

    if (file.size === 0) {
      this.imageError.set('Izabrani fajl je prazan.');
      return;
    }

    if (!this.allowedTypes.includes(file.type)) {
      this.imageError.set('Dozvoljeni formati su JPG i PNG.');
      return;
    }

    if (file.size > this.maxFileSize) {
      this.imageError.set('Slika ne sme biti veća od 5 MB.');
      return;
    }

    this.selectedImage = file;
    this.selectedFileName.set(file.name);
    this.setImage(file);
  }

  private setImage(image: Blob): void {

    this.clearImage();
    this.imageUrl.set(URL.createObjectURL(image));
  }

  private clearImage(): void {

    const url = this.imageUrl();

    if (url) {
      URL.revokeObjectURL(url);
    }

    this.imageUrl.set(null);
  }

  saveProfile(): void {

    if (this.loading() || this.saving() || this.imageError()) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.error.set('');

    const { region, biography } = this.form.getRawValue();

    this.profileService.updateProfile(
      region,
      biography,
      this.selectedImage
    ).pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.router.navigate(['/profile']);
        },
        error: (error: HttpErrorResponse) => {
          this.saving.set(false);

          if (typeof error.error === 'string' && error.error) {
            this.error.set(error.error);
          } else {
            this.error.set('Došlo je do greške pri čuvanju profila.');
          }
        }
      });
  }

  cancel(): void {

    if (!this.saving()) {
      this.router.navigate(['/profile']);
    }
  }
}