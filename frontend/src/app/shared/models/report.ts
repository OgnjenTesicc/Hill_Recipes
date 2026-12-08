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
