import { Component, DestroyRef, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, of, switchMap } from 'rxjs';

import { ProfileService } from '../../../core/services/profile';
import { Profile } from '../../../shared/models/profile';

@Component({
  // eslint-disable-next-line @angular-eslint/prefer-standalone
  standalone: false,
  selector: 'app-profile-page',
  templateUrl: './profile-page.html',
  styleUrl: './profile-page.css',
})
export class ProfilePage {

  private profileService = inject(ProfileService);
  private route = inject(ActivatedRoute);
  private destroyRef = inject(DestroyRef);

  readonly profile = signal<Profile | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly imageUrl = signal<string | null>(null);
  readonly isOwnProfile = signal(false);

  constructor() {

    this.destroyRef.onDestroy(() => {
      this.clearImage();
    });

    this.route.paramMap.pipe(
      switchMap(params => {
        this.loading.set(true);
        this.error.set('');
        this.profile.set(null);
        this.clearImage();

        const username = params.get('username');

        this.isOwnProfile.set(!username);

        const request = username
          ? this.profileService.getProfile(username)
          : this.profileService.getMyProfile();

        return request.pipe(
          catchError((error: HttpErrorResponse) => {
            this.loading.set(false);

            this.error.set(
              error.status === 404
                ? 'Korisnik nije pronađen.'
                : 'Došlo je do greške pri učitavanju profila.'
            );

            return EMPTY;
          }),
          switchMap(profile => {

            this.profile.set(profile);
            this.loading.set(false);

            if (!profile.profileImageUrl) {
              return of(null);
            }

            return this.profileService
              .getProfileImage(profile.username)
              .pipe(catchError(() => of(null)));
          })
        );
      }),
      takeUntilDestroyed()
    ).subscribe(image => {

      if (image) {
        this.imageUrl.set(URL.createObjectURL(image));
      }
    });
  }

  private clearImage(): void {

    const url = this.imageUrl();

    if (url) {
      URL.revokeObjectURL(url);
    }

    this.imageUrl.set(null);
  }
}