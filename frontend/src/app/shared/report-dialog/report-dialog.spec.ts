import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

import { ReportDialog, ReportDialogData } from './report-dialog';
import { API_URL } from '../../core/api';

describe('ReportDialog', () => {
  let component: ReportDialog;
  let fixture: ComponentFixture<ReportDialog>;
  let httpMock: HttpTestingController;
  const dialogRef = { close: vi.fn() };

  const data: ReportDialogData = {
    contentType: 'COMMENT',
    contentId: 42,
    contentLabel: 'Krempita (komentar)',
  };

  beforeEach(async () => {
    dialogRef.close.mockClear();

    await TestBed.configureTestingModule({
      imports: [ReportDialog],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MatDialogRef, useValue: dialogRef },
        { provide: MAT_DIALOG_DATA, useValue: data },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ReportDialog);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    await fixture.whenStable();
  });

  afterEach(() => httpMock.verify());

  it('shows the kind of content and its label', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h2')?.textContent).toContain('Prijavi komentar');
    expect(el.querySelector('.report-subject')?.textContent).toContain('Krempita');
  });

  it('does not send a report without a reason', () => {
    component.submit();

    httpMock.expectNone(`${API_URL}/reports`);
    expect(component.form.controls.reason.hasError('required')).toBe(true);
    expect(dialogRef.close).not.toHaveBeenCalled();
  });

  it('sends the report and closes with true', () => {
    component.form.setValue({ reason: 'Spam', description: '  Ponavlja se  ' });

    component.submit();

    const req = httpMock.expectOne(`${API_URL}/reports`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      contentType: 'COMMENT',
      contentId: 42,
      reason: 'Spam',
      description: 'Ponavlja se',
    });
    req.flush({ id: 1, status: 'NEW' });

    expect(dialogRef.close).toHaveBeenCalledWith(true);
  });

  it('leaves out an empty description', () => {
    component.form.setValue({ reason: 'Uvreda', description: '   ' });

    component.submit();

    const req = httpMock.expectOne(`${API_URL}/reports`);
    expect(req.request.body.description).toBeUndefined();
    req.flush({ id: 1, status: 'NEW' });
  });

  it('shows the server message and stays open when sending fails', async () => {
    component.form.setValue({ reason: 'Spam', description: '' });

    component.submit();

    httpMock
      .expectOne(`${API_URL}/reports`)
      .flush('Korisnik nije pronađen.', { status: 404, statusText: 'Not Found' });
    await fixture.whenStable();

    expect(dialogRef.close).not.toHaveBeenCalled();
    expect((fixture.nativeElement as HTMLElement).querySelector('.report-error')?.textContent)
      .toContain('Korisnik nije pronađen.');
  });

  it('closes with false on cancel', () => {
    component.cancel();
    expect(dialogRef.close).toHaveBeenCalledWith(false);
  });
});
