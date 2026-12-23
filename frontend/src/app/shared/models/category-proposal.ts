export type CategoryProposalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface CreateCategoryProposalRequest {
  element: string;
  proposedName: string;
  explanation?: string;
}

export interface CategoryProposal {
  id: number;
  element: string;
  proposedName: string;
  explanation: string | null;
  status: CategoryProposalStatus;
  createdAt: string;
  // Set when the proposal has been rejected, or another category has been suggested.
  decisionNote?: string | null;
  suggestedCategoryName?: string | null;
}

// A proposal as the administrator sees it.
export interface AdminCategoryProposal {
  id: number;
  proposerUsername: string;
  element: string;
  proposedName: string;
  explanation: string | null;
  status: CategoryProposalStatus;
  createdAt: string;
  decisionNote: string | null;
  suggestedCategoryId: number | null;
  suggestedCategoryName: string | null;
  decidedAt: string | null;
}

// Names of the statuses in the table of the user's proposals.
export const CATEGORY_PROPOSAL_STATUS_LABELS: Record<CategoryProposalStatus, string> = {
  PENDING: 'Na čekanju',
  APPROVED: 'Prihvaćen',
  REJECTED: 'Odbijen',
};

// A rejected proposal with a suggested category is shown as a suggestion, not as a plain rejection.
export function categoryProposalStatusLabel(proposal: {
  status: CategoryProposalStatus;
  suggestedCategoryName?: string | null;
}): string {
  return proposal.status === 'REJECTED' && proposal.suggestedCategoryName
    ? 'Predložena druga kategorija'
    : CATEGORY_PROPOSAL_STATUS_LABELS[proposal.status];
}
