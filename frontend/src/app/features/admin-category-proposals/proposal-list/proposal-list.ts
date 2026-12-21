import { Component, DestroyRef, ElementRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute } from '@angular/router';
import { catchError, EMPTY, filter, map, Observable, of, switchMap } from 'rxjs';

import { AdminCategoryProposalService } from '../../../core/services/admin-category-proposal';
import { NotificationSocketService } from '../../../core/services/notification-socket';
import {
  AdminCategoryProposal,
  categoryProposalStatusLabel,
} from '../../../shared/models/category-proposal';
import { AdminApiService } from '../../admin/admin-api';
import { IngredientCategory } from '../../admin/admin-models';

export const DECISION_TEXT_MAX_LENGTH = 500;

export type Decision = 'accept' | 'reject' | 'suggest';

// Proposals of new ingredient categories for the administrator. New and processed
// proposals are separate; the chosen list is kept in the address (?list=processed).
// A new proposal is accepted, rejected with a reason, or answered with an existing
// category. The decision is confirmed in a second step.
@Component({
  // eslint-disable-next-line @angular-eslint/prefer-standalone
  standalone: false,
  selector: 'app-proposal-list',
  templateUrl: './proposal-list.html',
  styleUrl: './proposal-list.css',
})
export class ProposalList {
  private proposalService = inject(AdminCategoryProposalService);
  private adminApi = inject(AdminApiService);
  private socket = inject(NotificationSocketService);
  private snackBar = inject(MatSnackBar);
  private route = inject(ActivatedRoute);
  private destroyRef = inject(DestroyRef);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly processed = signal(false);
  readonly proposals = signal<AdminCategoryProposal[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  // Shown when the proposal from a notification is not among the new ones any more.
  readonly notice = signal('');

  readonly selected = signal<AdminCategoryProposal | null>(null);
  readonly decision = signal<Decision>('accept');
  readonly confirming = signal(false);
  readonly saving = signal(false);
  readonly decisionError = signal('');

  readonly categories = signal<IngredientCategory[]>([]);
  readonly categoriesError = signal('');

  readonly reason = new FormControl('', {
    nonNullable: true,
    // At least one character that is not a space.
    validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(DECISION_TEXT_MAX_LENGTH)],
  });
  readonly categoryId = new FormControl<number | null>(null, [Validators.required]);
  readonly note = new FormControl('', {
    nonNullable: true,
    validators: [Validators.maxLength(DECISION_TEXT_MAX_LENGTH)],
  });
  readonly textMaxLength = DECISION_TEXT_MAX_LENGTH;

  readonly statusLabel = categoryProposalStatusLabel;

  constructor() {
    this.route.queryParamMap
      .pipe(
        switchMap(params => {
          const processed = params.get('list') === 'processed';
          this.processed.set(processed);
          this.loading.set(true);
          this.error.set('');
          this.notice.set('');
          this.closeDecision();
          // The proposal a notification points to (?proposal=id).
          const wanted = Number(params.get('proposal'));

          return this.load().pipe(
            map(proposals => ({ proposals, failed: false, wanted })),
            catchError(() => of({ proposals: [] as AdminCategoryProposal[], failed: true, wanted })),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe(({ proposals, failed, wanted }) => {
        this.proposals.set(proposals);
        this.error.set(failed ? 'Predloge trenutno nije moguće učitati. Pokušajte ponovo.' : '');
        this.loading.set(false);
        if (!failed && !this.processed() && Number.isSafeInteger(wanted) && wanted > 0) {
          this.showWanted(proposals, wanted);
        }
      });

    // A new proposal or a decision arrives as a notification: the list is updated
    // without a reload of the page and without closing the open decision.
    this.socket.received
      .pipe(
        filter(notification => notification.type === 'CATEGORY_PROPOSAL'),
        switchMap(() => this.load().pipe(catchError(() => EMPTY))),
        takeUntilDestroyed(),
      )
      .subscribe(proposals => this.proposals.set(proposals));
  }

  open(proposal: AdminCategoryProposal): void {
    this.closeDecision();
    this.selected.set(proposal);
    // The decision card is below the table, so the page moves down to it.
    setTimeout(() =>
      this.host.nativeElement.querySelector('.card')?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    );
  }

  closeDecision(): void {
    this.selected.set(null);
    this.decision.set('accept');
    this.confirming.set(false);
    this.decisionError.set('');
    this.reason.reset();
    this.categoryId.reset();
    this.note.reset();
  }

  choose(decision: Decision): void {
    this.decision.set(decision);
    this.confirming.set(false);
    this.decisionError.set('');
    if (decision === 'suggest' && this.categories().length === 0) {
      this.loadCategories();
    }
  }

  // First step: check the input and show what is about to happen.
  review(): void {
    this.reason.markAsTouched();
    this.categoryId.markAsTouched();
    const control = { accept: null, reject: this.reason, suggest: this.categoryId }[this.decision()];
    if (control?.invalid || this.note.invalid) {
      return;
    }
    this.confirming.set(true);
  }

  // Second step: send the decision.
  confirm(): void {
    const proposal = this.selected();
    if (!proposal || this.saving()) {
      return;
    }

    this.saving.set(true);
    this.decisionError.set('');
    this.send(proposal)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.proposals.update(list => list.filter(item => item.id !== proposal.id));
          this.closeDecision();
          this.saving.set(false);
          this.snackBar.open('Odluka je sačuvana. Korisnik je dobio obaveštenje.', 'U redu', {
            duration: 5000,
          });
        },
        error: (err: HttpErrorResponse) => {
          this.saving.set(false);
          this.confirming.set(false);
          this.decisionError.set(
            typeof err.error === 'string' && err.error.trim() && err.status > 0 && err.status < 500
              ? err.error
              : 'Odluku nije moguće sačuvati. Pokušajte ponovo.',
          );
        },
      });
  }

  // The sentence shown before the decision is confirmed.
  summary(proposal: AdminCategoryProposal): string {
    switch (this.decision()) {
      case 'accept':
        return `Prihvatate predlog. Kategorija „${proposal.proposedName}“ biće dodata na listu kategorija.`;
      case 'reject':
        return `Odbijate predlog. Razlog koji će korisnik videti: ${this.reason.value.trim()}`;
      default:
        return `Umesto nove kategorije „${proposal.proposedName}“ korisniku predlažete postojeću kategoriju „${this.categoryName()}“.`;
    }
  }

  // Opens the decision for the proposal of the notification, or explains why it cannot be opened.
  private showWanted(proposals: AdminCategoryProposal[], id: number): void {
    const found = proposals.find(proposal => proposal.id === id);
    if (found) {
      this.open(found);
    } else {
      this.notice.set('Predlog iz obaveštenja više nije među novim predlozima. Verovatno je već obrađen.');
    }
  }

  private load(): Observable<AdminCategoryProposal[]> {
    return this.processed() ? this.proposalService.getProcessed() : this.proposalService.getPending();
  }

  private send(proposal: AdminCategoryProposal): Observable<AdminCategoryProposal> {
    switch (this.decision()) {
      case 'accept':
        return this.proposalService.accept(proposal.id);
      case 'reject':
        return this.proposalService.reject(proposal.id, this.reason.value.trim());
      default:
        return this.proposalService.suggest(
          proposal.id,
          this.categoryId.value as number,
          this.note.value.trim() || undefined,
        );
    }
  }

  private categoryName(): string {
    return this.categories().find(category => category.id === this.categoryId.value)?.name ?? '';
  }

  // The list of categories is loaded once, when the administrator first needs it.
  private loadCategories(): void {
    this.categoriesError.set('');
    this.adminApi
      .page<IngredientCategory>('ingredient-categories', { page: 0, size: 100, sort: 'name', dir: 'asc', q: '' })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: page => this.categories.set(page.content),
        error: () => this.categoriesError.set('Kategorije trenutno nije moguće učitati.'),
      });
  }
}
