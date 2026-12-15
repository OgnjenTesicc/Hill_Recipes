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
}

// Names of the statuses in the table of the user's proposals.
export const CATEGORY_PROPOSAL_STATUS_LABELS: Record<CategoryProposalStatus, string> = {
  PENDING: 'Na čekanju',
  APPROVED: 'Prihvaćen',
  REJECTED: 'Odbijen',
};
