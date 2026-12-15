import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, convertToParamMap, provideRouter, RouterLink } from '@angular/router';
import { of, throwError } from 'rxjs';

import { ReportDetails } from './report-details';
import { AdminReportService } from '../../../core/services/admin-report';
import { AdminReport } from '../../../shared/models/report';

describe('ReportDetails', () => {
  let fixture: ComponentFixture<ReportDetails>;

  const service = {
    getReport: vi.fn(),
    getReportedRecipe: vi.fn(),
    getReportedRecipeImage: vi.fn(),
  };

  const report = (over: Partial<AdminReport> = {}): AdminReport => ({
    id: 7,
    contentType: 'RECIPE',
    contentId: 5,
    contentName: 'Gulaš',
    contentRemoved: false,
    reason: 'Spam',
    description: 'Ponavlja se',
    status: 'NEW',
    reporterUsername: 'marko',
    createdAt: '2026-12-01T10:00:00',
    ...over,
  });

  const setup = async (id = '7') => {
    await TestBed.configureTestingModule({
      declarations: [ReportDetails],
      imports: [RouterLink],
      providers: [
        provideRouter([]),
        { provide: AdminReportService, useValue: service },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id }) } },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(ReportDetails);
    await fixture.whenStable();
  };

  const element = () => fixture.nativeElement as HTMLElement;
  const text = () => element().textContent ?? '';

  beforeEach(() => {
    service.getReport.mockReset().mockReturnValue(of(report()));
    service.getReportedRecipe
      .mockReset()
      .mockReturnValue(of({ id: 5, name: 'Gulaš', authorUsername: 'ana', story: 'Bakin recept' }));
    service.getReportedRecipeImage.mockReset().mockReturnValue(of(new Blob(['x'])));
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
  });

  it('shows the report and the reported recipe', async () => {
    await setup();

    expect(service.getReport).toHaveBeenCalledWith(7);
    expect(service.getReportedRecipe).toHaveBeenCalledWith(5);
    for (const part of ['Spam', 'Ponavlja se', 'marko', '01.12.2026.', 'Gulaš', 'ana']) {
      expect(text()).toContain(part);
    }
    expect(element().querySelector('.open-link')?.getAttribute('href')).toBe('/recipes/5');
    expect(element().querySelector('img')).not.toBeNull();
  });

  it('shows a removed recipe without the link to its page', async () => {
    service.getReport.mockReturnValue(of(report({ status: 'ACCEPTED', contentRemoved: true })));
    await setup();

    expect(text()).toContain('Gulaš');
    expect(text()).toContain('Recept je uklonjen');
    expect(element().querySelector('.open-link')).toBeNull();
  });

  it('shows the recipe also when its image cannot be loaded', async () => {
    service.getReportedRecipeImage.mockReturnValue(throwError(() => new Error('fail')));
    await setup();

    expect(text()).toContain('Gulaš');
    expect(element().querySelector('img')).toBeNull();
  });

  it('does not load a recipe for a reported comment', async () => {
    service.getReport.mockReturnValue(of(report({ contentType: 'COMMENT', contentName: null })));
    await setup();

    expect(service.getReportedRecipe).not.toHaveBeenCalled();
    expect(text()).toContain('Komentar #5');
  });

  it('shows a message when the report does not exist', async () => {
    service.getReport.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 404 })),
    );
    await setup();

    expect(text()).toContain('Prijava nije pronađena.');
  });

  it('does not call the server for a wrong address', async () => {
    await setup('abc');

    expect(service.getReport).not.toHaveBeenCalled();
    expect(text()).toContain('Prijava nije pronađena.');
  });
});
