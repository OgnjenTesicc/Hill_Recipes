import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, switchMap } from 'rxjs';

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

  readonly profile = signal<Profile | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');

  constructor() {
    this.route.paramMap.pipe(
      switchMap(params => {
        this.loading.set(true);
        this.error.set('');
        this.profile.set(null);

        const username = params.get('username');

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
          })
        );
      }),
      takeUntilDestroyed()
    ).subscribe(profile => {
      this.profile.set(profile);
      this.loading.set(false);
    });
  }
}