import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of } from 'rxjs';

import { ReportButton } from './report-button';
import { ReportDialog } from '../report-dialog/report-dialog';

describe('ReportButton', () => {
  let fixture: ComponentFixture<ReportButton>;
  const dialog = { open: vi.fn() };
  const snackBar = { open: vi.fn() };

  const setup = async (dialogResult: boolean) => {
    dialog.open.mockReset();
    snackBar.open.mockReset();
    dialog.open.mockReturnValue({ afterClosed: () => of(dialogResult) });

    await TestBed.configureTestingModule({
      imports: [ReportButton],
      providers: [
        { provide: MatDialog, useValue: dialog },
        { provide: MatSnackBar, useValue: snackBar },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ReportButton);
    fixture.componentRef.setInput('contentType', 'RECIPE');
    fixture.componentRef.setInput('contentId', 12);
    fixture.componentRef.setInput('contentLabel', 'Domaća pita sa sirom');
    await fixture.whenStable();
  };

  const button = () => (fixture.nativeElement as HTMLElement).querySelector('button') as HTMLButtonElement;

  it('shows the label "Prijavi"', async () => {
    await setup(false);
    expect(button().textContent?.trim()).toBe('Prijavi');
  });

  it('opens the report form for the given content', async () => {
    await setup(false);

    button().click();

    expect(dialog.open).toHaveBeenCalledTimes(1);
    const [component, config] = dialog.open.mock.calls[0];
    expect(component).toBe(ReportDialog);
    expect(config.data).toEqual({
      contentType: 'RECIPE',
      contentId: 12,
      contentLabel: 'Domaća pita sa sirom',
    });
  });

  it('shows a confirmation after the report is sent', async () => {
    await setup(true);

    button().click();

    expect(snackBar.open).toHaveBeenCalledTimes(1);
    expect(snackBar.open.mock.calls[0][0]).toContain('Prijava je poslata');
  });

  it('shows no confirmation when the form is cancelled', async () => {
    await setup(false);

    button().click();

    expect(snackBar.open).not.toHaveBeenCalled();
  });
});
