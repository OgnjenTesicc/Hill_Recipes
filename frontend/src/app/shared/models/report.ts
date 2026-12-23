export type ReportContentType = 'RECIPE' | 'COMMENT' | 'PHOTO';

export type ReportStatus = 'NEW' | 'ACCEPTED' | 'REJECTED' | 'WITHDRAWN';

export interface CreateReportRequest {
  contentType: ReportContentType;
  contentId: number;
  reason: string;
  description?: string;
}

export interface Report {
  id: number;
  contentType: ReportContentType;
  contentId: number;
  reason: string;
  description: string | null;
  status: ReportStatus;
  createdAt: string;
}

// A report as the administrator sees it. The name is null when it is not known.
export interface AdminReport extends Report {
  contentName: string | null;
  contentRemoved: boolean;
  reporterUsername: string;
  rejectionReason: string | null;
}

// Used in the title of the report dialog: "Prijavi recept".
export const REPORT_CONTENT_NAMES: Record<ReportContentType, string> = {
  RECIPE: 'recept',
  COMMENT: 'komentar',
  PHOTO: 'fotografiju',
};

// Reasons the user can choose from in the report form.
export const REPORT_REASONS: string[] = [
  'Neprimeren sadržaj',
  'Uvreda',
  'Lažna fotografija',
  'Spam',
  'Drugo',
];

// Names of the content types in the "Moje prijave" table.
export const REPORT_CONTENT_LABELS: Record<ReportContentType, string> = {
  RECIPE: 'Recept',
  COMMENT: 'Komentar',
  PHOTO: 'Fotografija',
};

// Names of the statuses in the "Moje prijave" table.
export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  NEW: 'Nova',
  ACCEPTED: 'Prihvaćena',
  REJECTED: 'Odbijena',
  WITHDRAWN: 'Povučena',
};
