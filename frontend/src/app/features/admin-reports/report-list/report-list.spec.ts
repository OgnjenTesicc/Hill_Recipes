import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, RouterLink } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';

import { ReportList } from './report-list';
import { AdminReportService } from '../../../core/services/admin-report';
import { AdminReport } from '../../../shared/models/report';

describe('ReportList', () => {
  let fixture: ComponentFixture<ReportList>;
  let params: BehaviorSubject<ReturnType<typeof convertToParamMap>>;

  const service = { getActiveReports: vi.fn(), getProcessedReports: vi.fn() };

  const report = (id: number, over: Partial<AdminReport> = {}): AdminReport => ({
    id,
    contentType: 'RECIPE',
    contentId: 5,
    contentName: 'Gulaš',
    contentRemoved: false,
    reason: 'Spam',
    description: null,
    status: 'NEW',
    reporterUsername: 'marko',
    rejectionReason: null,
    createdAt: '2026-12-01T10:00:00',
    ...over,
  });

  const setup = async (queryParams: Record<string, string> = {}) => {
    params = new BehaviorSubject(convertToParamMap(queryParams));
    await TestBed.configureTestingModule({
      declarations: [ReportList],
      imports: [RouterLink],
      providers: [
        provideRouter([]),
        { provide: AdminReportService, useValue: service },
        { provide: ActivatedRoute, useValue: { queryParamMap: params.asObservable() } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(ReportList);
    await fixture.whenStable();
  };

  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';

  beforeEach(() => {
    service.getActiveReports.mockReset().mockReturnValue(of([report(1)]));
    service.getProcessedReports.mockReset().mockReturnValue(of([]));
  });

  it('shows active reports with the reason, the reporter and the date', async () => {
    await setup();

    expect(service.getProcessedReports).not.toHaveBeenCalled();
    for (const part of ['Gulaš', 'Spam', 'marko', '01.12.2026.', 'Nova']) {
      expect(text()).toContain(part);
    }
    const link = (fixture.nativeElement as HTMLElement).querySelector('.open-link');
    expect(link?.getAttribute('href')).toBe('/admin/reports/1');
  });

  it('shows processed reports separately', async () => {
    await setup();
    service.getProcessedReports.mockReturnValue(of([report(2, { status: 'ACCEPTED' })]));

    params.next(convertToParamMap({ list: 'processed' }));
    await fixture.whenStable();

    expect(text()).toContain('Prihvaćena');
    expect(text()).not.toContain('Nova');
  });

  it('shows the kind and the number when the name is not known', async () => {
    service.getActiveReports.mockReturnValue(
      of([report(1, { contentType: 'COMMENT', contentId: 42, contentName: null })]),
    );
    await setup();

    expect(text()).toContain('Komentar #42');
  });

  it('shows a message for an empty list', async () => {
    await setup({ list: 'processed' });

    expect(text()).toContain('Još nema obrađenih prijava.');
  });

  it('shows an error and can still change the list', async () => {
    service.getActiveReports.mockReturnValue(throwError(() => new Error('fail')));
    await setup();
    expect(text()).toContain('Prijave trenutno nije moguće učitati.');

    params.next(convertToParamMap({ list: 'processed' }));
    await fixture.whenStable();
    expect(text()).toContain('Još nema obrađenih prijava.');
  });
});
