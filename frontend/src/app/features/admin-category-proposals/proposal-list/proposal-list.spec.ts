import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, convertToParamMap, provideRouter, RouterLink } from '@angular/router';
import { BehaviorSubject, of, Subject, throwError } from 'rxjs';

import { ProposalList } from './proposal-list';
import { NotificationSocketService } from '../../../core/services/notification-socket';
import { AppNotification } from '../../../shared/models/notification';
import { AdminCategoryProposalService } from '../../../core/services/admin-category-proposal';
import { AdminCategoryProposal } from '../../../shared/models/category-proposal';
import { AdminApiService } from '../../admin/admin-api';

describe('ProposalList', () => {
  let fixture: ComponentFixture<ProposalList>;
  let component: ProposalList;
  let params: BehaviorSubject<ReturnType<typeof convertToParamMap>>;

  const service = {
    getPending: vi.fn(),
    getProcessed: vi.fn(),
    accept: vi.fn(),
    reject: vi.fn(),
    suggest: vi.fn(),
  };
  const adminApi = { page: vi.fn() };
  let received: Subject<AppNotification>;

  const proposal = (id: number, over: Partial<AdminCategoryProposal> = {}): AdminCategoryProposal => ({
    id,
    proposerUsername: 'marko',
    element: 'Kinoa',
    proposedName: 'Žitarice',
    explanation: null,
    status: 'PENDING',
    createdAt: '2026-12-15T10:00:00',
    decisionNote: null,
    suggestedCategoryId: null,
    suggestedCategoryName: null,
    decidedAt: null,
    ...over,
  });

  const setup = async (queryParams: Record<string, string> = {}) => {
    params = new BehaviorSubject(convertToParamMap(queryParams));
    received = new Subject<AppNotification>();
    await TestBed.configureTestingModule({
      declarations: [ProposalList],
      imports: [RouterLink, ReactiveFormsModule],
      providers: [
        provideRouter([]),
        { provide: AdminCategoryProposalService, useValue: service },
        { provide: AdminApiService, useValue: adminApi },
        { provide: NotificationSocketService, useValue: { received } },
        { provide: ActivatedRoute, useValue: { queryParamMap: params.asObservable() } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(ProposalList);
    component = fixture.componentInstance;
    await fixture.whenStable();
  };

  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';

  beforeEach(() => {
    service.getPending.mockReset().mockReturnValue(of([proposal(1), proposal(2, { proposedName: 'Začini' })]));
    service.getProcessed.mockReset().mockReturnValue(of([]));
    service.accept.mockReset().mockReturnValue(of(proposal(1, { status: 'APPROVED' })));
    service.reject.mockReset().mockReturnValue(of(proposal(1, { status: 'REJECTED' })));
    service.suggest.mockReset().mockReturnValue(of(proposal(1, { status: 'REJECTED' })));
    adminApi.page.mockReset().mockReturnValue(of({ content: [{ id: 7, name: 'Povrće' }] }));
  });

  it('shows new proposals with the user and the date', async () => {
    await setup();

    expect(service.getProcessed).not.toHaveBeenCalled();
    for (const part of ['Žitarice', 'Začini', 'Kinoa', 'marko', '15.12.2026.', 'Na čekanju']) {
      expect(text()).toContain(part);
    }
  });

  it('shows processed proposals with the decision', async () => {
    await setup();
    service.getProcessed.mockReturnValue(
      of([
        proposal(3, { status: 'REJECTED', decisionNote: 'Već postoji', suggestedCategoryName: 'Povrće' }),
        proposal(4, { status: 'APPROVED' }),
      ]),
    );

    params.next(convertToParamMap({ list: 'processed' }));
    await fixture.whenStable();

    for (const part of ['Predložena druga kategorija', 'Predložena kategorija: Povrće.', 'Već postoji', 'Prihvaćen']) {
      expect(text()).toContain(part);
    }
  });

  it('shows an error and an empty list', async () => {
    service.getPending.mockReturnValue(throwError(() => new Error('fail')));
    await setup();
    expect(text()).toContain('Predloge trenutno nije moguće učitati.');

    service.getProcessed.mockReturnValue(of([]));
    params.next(convertToParamMap({ list: 'processed' }));
    await fixture.whenStable();
    expect(text()).toContain('Još nema obrađenih predloga.');
  });

  it('accepts a proposal after the confirmation and removes it from the list', async () => {
    await setup();

    component.open(component.proposals()[0]);
    component.review();
    expect(component.confirming()).toBe(true);
    expect(service.accept).not.toHaveBeenCalled();

    component.confirm();
    await fixture.whenStable();

    expect(service.accept).toHaveBeenCalledWith(1);
    expect(component.proposals().map(p => p.id)).toEqual([2]);
    expect(component.selected()).toBeNull();
  });

  it('does not reject without a reason', async () => {
    await setup();

    component.open(component.proposals()[0]);
    component.choose('reject');
    component.reason.setValue('   ');
    component.review();

    expect(component.confirming()).toBe(false);
    expect(service.reject).not.toHaveBeenCalled();

    component.reason.setValue(' Već postoji ');
    component.review();
    component.confirm();

    expect(service.reject).toHaveBeenCalledWith(1, 'Već postoji');
  });

  it('suggests an existing category', async () => {
    await setup();

    component.open(component.proposals()[0]);
    component.choose('suggest');
    expect(adminApi.page).toHaveBeenCalledOnce();

    component.review();
    expect(component.confirming()).toBe(false);

    component.categoryId.setValue(7);
    component.review();
    expect(component.summary(component.proposals()[0])).toContain('„Povrće“');

    component.confirm();
    expect(service.suggest).toHaveBeenCalledWith(1, 7, undefined);
  });

  it('shows the message of the server when the proposal was already processed', async () => {
    service.accept.mockReturnValue(
      throwError(() => ({ status: 409, error: 'Predlog je već obrađen' })),
    );
    await setup();

    component.open(component.proposals()[0]);
    component.review();
    component.confirm();

    expect(component.decisionError()).toBe('Predlog je već obrađen');
    expect(component.proposals().length).toBe(2);
  });

  it('updates the list when a notification about a proposal arrives', async () => {
    await setup();
    service.getPending.mockReturnValue(of([proposal(5, { proposedName: 'Nova kategorija' })]));

    received.next({ id: 1, type: 'GENERAL', message: 'Nešto drugo', createdAt: '', read: false });
    await fixture.whenStable();
    expect(text()).not.toContain('Nova kategorija');

    received.next({ id: 2, type: 'CATEGORY_PROPOSAL', message: 'Novi predlog', createdAt: '', read: false });
    await fixture.whenStable();
    expect(text()).toContain('Nova kategorija');
  });

  it('opens the decision for the proposal of the notification', async () => {
    await setup({ proposal: '2' });

    expect(component.selected()?.id).toBe(2);
    expect(text()).toContain('Odluka o predlogu „Začini“');
  });

  it('explains when the proposal of the notification is not among the new ones', async () => {
    await setup({ proposal: '99' });

    expect(component.selected()).toBeNull();
    expect(text()).toContain('Predlog iz obaveštenja više nije među novim predlozima.');
  });
});
