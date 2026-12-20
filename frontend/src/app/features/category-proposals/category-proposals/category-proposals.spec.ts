import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of, Subject, throwError } from 'rxjs';

import { CategoryProposals } from './category-proposals';
import { NotificationSocketService } from '../../../core/services/notification-socket';
import { AppNotification } from '../../../shared/models/notification';
import { CategoryProposalService } from '../../../core/services/category-proposal';
import { CategoryProposal } from '../../../shared/models/category-proposal';

describe('CategoryProposals', () => {
  let fixture: ComponentFixture<CategoryProposals>;

  const proposalService = { getMyProposals: vi.fn(), createProposal: vi.fn() };
  const snackBar = { open: vi.fn() };
  let received: Subject<AppNotification>;

  const proposal = (id: number, name: string): CategoryProposal => ({
    id,
    element: 'Kinoa',
    proposedName: name,
    explanation: null,
    status: 'PENDING',
    createdAt: '2026-12-15T10:00:00',
  });

  const setup = async (proposals: CategoryProposal[] | Error = []) => {
    proposalService.getMyProposals.mockReset();
    proposalService.createProposal.mockReset();
    snackBar.open.mockReset();
    received = new Subject<AppNotification>();
    proposalService.getMyProposals.mockReturnValue(
      proposals instanceof Error ? throwError(() => proposals) : of(proposals),
    );

    await TestBed.configureTestingModule({
      declarations: [CategoryProposals],
      imports: [ReactiveFormsModule],
      providers: [
        { provide: CategoryProposalService, useValue: proposalService },
        { provide: MatSnackBar, useValue: snackBar },
        { provide: NotificationSocketService, useValue: { received } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CategoryProposals);
    await fixture.whenStable();
  };

  const root = () => fixture.nativeElement as HTMLElement;
  const text = () => root().textContent ?? '';

  const fill = async (element: string, name: string, explanation = '') => {
    const set = (id: string, value: string) => {
      const input = root().querySelector<HTMLInputElement | HTMLTextAreaElement>(id)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    };
    set('#proposal-element', element);
    set('#proposal-name', name);
    set('#proposal-explanation', explanation);
    await fixture.whenStable();
  };

  const submit = async () => {
    root().querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  };

  it('shows a message when the user has no proposals', async () => {
    await setup([]);

    expect(text()).toContain('Još niste poslali nijedan predlog.');
  });

  it('lists the proposals of the user with their status', async () => {
    await setup([proposal(2, 'Žitarice'), proposal(1, 'Začini')]);

    const rows = root().querySelectorAll('tbody tr');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('Žitarice');
    expect(rows[0].textContent).toContain('Na čekanju');
  });

  it('shows a message when the proposals cannot be loaded', async () => {
    await setup(new Error('fail'));

    expect(text()).toContain('Predloge trenutno nije moguće učitati.');
  });

  it('does not send the form while the element and the name are empty', async () => {
    await setup([]);
    await fill('   ', '');

    await submit();

    expect(proposalService.createProposal).not.toHaveBeenCalled();
    expect(text()).toContain('Element je obavezan.');
    expect(text()).toContain('Predloženi naziv je obavezan.');
  });

  it('sends the trimmed proposal, shows it at the top and confirms it', async () => {
    await setup([proposal(1, 'Začini')]);
    proposalService.createProposal.mockReturnValue(of(proposal(2, 'Žitarice')));
    await fill('  Kinoa ', ' Žitarice ', '  Nije povrće ');

    await submit();

    expect(proposalService.createProposal).toHaveBeenCalledWith({
      element: 'Kinoa',
      proposedName: 'Žitarice',
      explanation: 'Nije povrće',
    });
    expect(root().querySelectorAll('tbody tr')[0].textContent).toContain('Žitarice');
    expect(root().querySelector<HTMLInputElement>('#proposal-name')!.value).toBe('');
    expect(snackBar.open.mock.calls[0][0]).toContain('Predlog je poslat');
  });

  it('sends no explanation when it is left empty', async () => {
    await setup([]);
    proposalService.createProposal.mockReturnValue(of(proposal(2, 'Žitarice')));
    await fill('Kinoa', 'Žitarice', '   ');

    await submit();

    expect(proposalService.createProposal).toHaveBeenCalledWith({
      element: 'Kinoa',
      proposedName: 'Žitarice',
      explanation: undefined,
    });
  });

  it('shows the message of the server and keeps the text when sending fails', async () => {
    await setup([]);
    proposalService.createProposal.mockReturnValue(
      throwError(
        () => new HttpErrorResponse({ status: 409, error: 'Kategorija sa tim nazivom već postoji' }),
      ),
    );
    await fill('Sir', 'Mlečni proizvodi');

    await submit();

    expect(text()).toContain('Kategorija sa tim nazivom već postoji');
    expect(root().querySelector<HTMLInputElement>('#proposal-name')!.value).toBe('Mlečni proizvodi');
    expect(snackBar.open).not.toHaveBeenCalled();
  });

  it('updates the table when a notification about a proposal arrives', async () => {
    await setup([proposal(1, 'Žitarice')]);
    proposalService.getMyProposals.mockReturnValue(
      of([{ ...proposal(1, 'Žitarice'), status: 'REJECTED', decisionNote: 'Već postoji' }]),
    );

    received.next({ id: 1, type: 'CATEGORY_PROPOSAL', message: 'Odbijen', createdAt: '', read: false });
    await fixture.whenStable();

    expect(text()).toContain('Već postoji');
  });
});
