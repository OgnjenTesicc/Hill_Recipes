import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { CategoryProposalService } from './category-proposal';
import { API_URL } from '../api';

describe('CategoryProposalService', () => {
  let service: CategoryProposalService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CategoryProposalService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('sends a new proposal to the server', () => {
    const request = { element: 'Kinoa', proposedName: 'Žitarice', explanation: 'Nije povrće' };

    service.createProposal(request).subscribe(proposal => {
      expect(proposal.id).toBe(3);
      expect(proposal.status).toBe('PENDING');
    });

    const req = httpMock.expectOne(`${API_URL}/category-proposals`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(request);
    req.flush({
      id: 3,
      element: 'Kinoa',
      proposedName: 'Žitarice',
      explanation: 'Nije povrće',
      status: 'PENDING',
      createdAt: '2026-12-15T20:00:00',
    });
  });

  it('loads the proposals of the logged in user', () => {
    service.getMyProposals().subscribe(proposals => {
      expect(proposals.length).toBe(1);
      expect(proposals[0].proposedName).toBe('Žitarice');
    });

    const req = httpMock.expectOne(`${API_URL}/category-proposals/my`);
    expect(req.request.method).toBe('GET');
    req.flush([
      {
        id: 3,
        element: 'Kinoa',
        proposedName: 'Žitarice',
        explanation: null,
        status: 'PENDING',
        createdAt: '2026-12-15T20:00:00',
      },
    ]);
  });
});
