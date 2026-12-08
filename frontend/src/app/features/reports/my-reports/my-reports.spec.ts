import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of, throwError } from 'rxjs';

import { MyReports } from './my-reports';
import { ReportService } from '../../../core/services/report';
import { Report } from '../../../shared/models/report';

describe('MyReports', () => {
  let fixture: ComponentFixture<MyReports>;
  let component: MyReports;

  const reportService = { getMyReports: vi.fn(), withdrawReport: vi.fn() };
  const snackBar = { open: vi.fn() };

  const report = (id: number, status: Report['status']): Report => ({
    id,
    contentType: 'COMMENT',
    contentId: 40 + id,
    reason: 'Uvreda',
    description: null,
    status,
    createdAt: '2026-11-22T10:00:00',
  });

  const setup = async (reports: Report[] | Error) => {
    reportService.getMyReports.mockReset();
    reportService.withdrawReport.mockReset();
    snackBar.open.mockReset();
    reportService.getMyReports.mockReturnValue(
      reports instanceof Error ? throwError(() => reports) : of(reports),
    );

    await TestBed.configureTestingModule({
      declarations: [MyReports],
      providers: [
        { provide: ReportService, useValue: reportService },
        { provide: MatSnackBar, useValue: snackBar },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MyReports);
    component = fixture.componentInstance;
    await fixture.whenStable();
  };

  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';
  const rows = () => (fixture.nativeElement as HTMLElement).querySelectorAll('tbody tr');
  const withdrawButtons = () =>
    (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('.withdraw-button');

  it('shows the reports with content, reason, date and status', async () => {
    await setup([report(1, 'NEW'), report(2, 'ACCEPTED')]);

    expect(rows().length).toBe(2);
    expect(text()).toContain('Komentar #41');
    expect(text()).toContain('Uvreda');
    expect(text()).toContain('22.11.2026.');
    expect(text()).toContain('Nova');
    expect(text()).toContain('Prihvaćena');
  });

  it('shows the withdraw button only for new reports', async () => {
    await setup([
      report(1, 'NEW'),
      report(2, 'ACCEPTED'),
      report(3, 'REJECTED'),
      report(4, 'WITHDRAWN'),
    ]);

    expect(withdrawButtons().length).toBe(1);
    expect(rows()[0].querySelector('.withdraw-button')).not.toBeNull();
  });

  it('shows a message when the user has no reports', async () => {
    await setup([]);

    expect(text()).toContain('Još niste poslali nijednu prijavu.');
    expect(rows().length).toBe(0);
  });

  it('shows an error when the reports cannot be loaded', async () => {
    await setup(new Error('fail'));

    expect(text()).toContain('Prijave trenutno nije moguće učitati');
  });

  it('withdraws a report and shows its new status', async () => {
    await setup([report(1, 'NEW')]);
    reportService.withdrawReport.mockReturnValue(of(report(1, 'WITHDRAWN')));

    withdrawButtons()[0].click();
    await fixture.whenStable();

    expect(reportService.withdrawReport).toHaveBeenCalledWith(1);
    expect(text()).toContain('Povučena');
    expect(withdrawButtons().length).toBe(0);
    expect(snackBar.open.mock.calls[0][0]).toBe('Prijava je povučena.');
  });

  it('shows the message from the server when withdrawing fails', async () => {
    await setup([report(1, 'NEW')]);
    reportService.withdrawReport.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: 'Prijava je već obrađena i ne može se povući.',
          }),
      ),
    );

    component.withdraw(component.reports()[0]);

    expect(snackBar.open.mock.calls[0][0]).toBe('Prijava je već obrađena i ne može se povući.');
    expect(component.reports()[0].status).toBe('NEW');
    expect(component.withdrawingId()).toBeNull();
  });

  it('does not try to withdraw a report that is not new', async () => {
    await setup([report(1, 'ACCEPTED')]);

    component.withdraw(component.reports()[0]);

    expect(reportService.withdrawReport).not.toHaveBeenCalled();
  });
});
