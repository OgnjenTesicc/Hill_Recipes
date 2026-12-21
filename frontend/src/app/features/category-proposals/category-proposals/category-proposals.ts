import { Component, DestroyRef, ElementRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { AbstractControl, FormControl, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { catchError, EMPTY, filter, switchMap } from 'rxjs';

import { CategoryProposalService } from '../../../core/services/category-proposal';
import { NotificationSocketService } from '../../../core/services/notification-socket';
import {
  categoryProposalStatusLabel,
  CategoryProposal,
} from '../../../shared/models/category-proposal';

export const ELEMENT_MAX_LENGTH = 255;
export const NAME_MAX_LENGTH = 100;
export const EXPLANATION_MAX_LENGTH = 1000;

// A text made only of spaces counts as empty.
function notBlank(control: AbstractControl): ValidationErrors | null {
  return String(control.value ?? '').trim() ? null : { required: true };
}

const ERROR_MESSAGES = {
  element: {
    required: 'Element je obavezan.',
    maxlength: `Element može imati najviše ${ELEMENT_MAX_LENGTH} karaktera.`,
  },
  proposedName: {
    required: 'Predloženi naziv je obavezan.',
    maxlength: `Predloženi naziv može imati najviše ${NAME_MAX_LENGTH} karaktera.`,
  },
  explanation: {
    maxlength: `Objašnjenje može imati najviše ${EXPLANATION_MAX_LENGTH} karaktera.`,
  },
} as const;

type FieldName = keyof typeof ERROR_MESSAGES;

// Page with the form for a proposal of a new ingredient category and the list
// of the proposals of the logged in user with their status.
@Component({
  // eslint-disable-next-line @angular-eslint/prefer-standalone
  standalone: false,
  selector: 'app-category-proposals',
  templateUrl: './category-proposals.html',
  styleUrl: './category-proposals.css',
})
export class CategoryProposals implements OnInit {
  private proposalService = inject(CategoryProposalService);
  private snackBar = inject(MatSnackBar);
  private socket = inject(NotificationSocketService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private destroyRef = inject(DestroyRef);

  readonly proposals = signal<CategoryProposal[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal('');
  readonly sending = signal(false);
  // The proposal a notification points to (?proposal=id); its row is marked in the table.
  readonly highlightedId = signal<number | null>(null);
  readonly sendError = signal('');

  readonly statusLabel = categoryProposalStatusLabel;
  readonly explanationMaxLength = EXPLANATION_MAX_LENGTH;

  readonly form = new FormGroup({
    element: new FormControl('', {
      nonNullable: true,
      validators: [notBlank, Validators.maxLength(ELEMENT_MAX_LENGTH)],
    }),
    proposedName: new FormControl('', {
      nonNullable: true,
      validators: [notBlank, Validators.maxLength(NAME_MAX_LENGTH)],
    }),
    explanation: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(EXPLANATION_MAX_LENGTH)],
    }),
  });

  ngOnInit(): void {
    this.readHighlight();
    // A notification about a decision leads to the table below the form. The page
    // moves down only when the table is loaded, otherwise it is not tall enough yet.
    // This listener is for a user who is already on the page; a user who arrives from
    // another page is handled when the table has been loaded.
    this.router.events
      .pipe(
        filter(event => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.readHighlight();
        if (!this.loading()) {
          this.scrollIfRequested();
        }
      });

    this.proposalService
      .getMyProposals()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: proposals => {
          this.proposals.set(proposals);
          this.loading.set(false);
          this.scrollIfRequested();
        },
        error: () => {
          this.loadError.set('Predloge trenutno nije moguće učitati. Pokušajte ponovo.');
          this.loading.set(false);
          this.scrollIfRequested();
        },
      });

    // The administrator's decision arrives as a notification: the table is updated at once.
    this.socket.received
      .pipe(
        filter(notification => notification.type === 'CATEGORY_PROPOSAL'),
        switchMap(() => this.proposalService.getMyProposals().pipe(catchError(() => EMPTY))),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(proposals => this.proposals.set(proposals));
  }

  // The timeout lets the table be drawn before the page moves.
  private scrollIfRequested(): void {
    if (this.route.snapshot.fragment !== 'moji-predlozi') {
      return;
    }
    setTimeout(() => {
      // The marked row is shown in the middle of the screen, with its neighbours around it.
      const row = this.host.nativeElement.querySelector('tr.highlighted');
      const target = row ?? this.host.nativeElement.querySelector('#moji-predlozi');
      target?.scrollIntoView({ behavior: 'smooth', block: row ? 'center' : 'start' });
    });
  }

  private readHighlight(): void {
    const id = Number(this.route.snapshot.queryParamMap.get('proposal'));
    this.highlightedId.set(Number.isSafeInteger(id) && id > 0 ? id : null);
  }

  // The message under a field, or an empty text while the field is valid or untouched.
  fieldError(name: FieldName): string {
    const control = this.form.controls[name];
    if (!control.touched || !control.errors) {
      return '';
    }
    const messages: Record<string, string> = ERROR_MESSAGES[name];
    const key = Object.keys(control.errors).find(error => error in messages);
    return key ? messages[key] : '';
  }

  submit(): void {
    if (this.sending()) {
      return;
    }
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }

    const { element, proposedName, explanation } = this.form.getRawValue();
    this.sending.set(true);
    this.sendError.set('');

    this.proposalService
      .createProposal({
        element: element.trim(),
        proposedName: proposedName.trim(),
        explanation: explanation.trim() || undefined,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: created => {
          this.proposals.update(list => [created, ...list]);
          this.form.reset();
          this.sending.set(false);
          this.snackBar.open('Predlog je poslat. Administrator je obavešten o njemu.', 'U redu', {
            duration: 6000,
          });
        },
        error: (err: HttpErrorResponse) => {
          this.sending.set(false);
          this.sendError.set(this.errorText(err));
        },
      });
  }

  private errorText(err: HttpErrorResponse): string {
    if (err.status === 0) {
      return 'Server trenutno nije dostupan. Pokušajte ponovo kasnije.';
    }
    if (typeof err.error === 'string' && err.error.trim() && err.status < 500) {
      return err.error;
    }
    return 'Predlog nije moguće poslati. Pokušajte ponovo.';
  }
}
