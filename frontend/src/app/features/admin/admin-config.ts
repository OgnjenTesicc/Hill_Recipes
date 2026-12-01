import { Observable } from 'rxjs';

import { AdminApiService } from './admin-api';

export interface ColumnDef<T> {
  key: string;
  label: string;
  /** Name of the field the server sorts by. A column without it is not sortable. */
  sortKey?: string;
  value: (row: T) => string;
  color?: (row: T) => string | null;
  chips?: (row: T) => string[];
}

export interface FieldOption {
  value: string | number;
  label: string;
}

export interface FieldDef {
  key: string;
  label: string;
  kind: 'text' | 'textarea' | 'select' | 'multiselect' | 'color';
  required?: boolean;
  maxLength?: number;
  hint?: string;
  options?: FieldOption[];
  loadOptions?: (api: AdminApiService) => Observable<FieldOption[]>;
  visibleWhen?: (values: Record<string, unknown>) => boolean;
}

export interface GroupDef {
  value: string;
  label: string;
}

export interface AdminResource<T extends { id: number }> {
  path: string;
  title: string;
  intro: string;
  addLabel: string;
  addTitle: string;
  editTitle: string;
  searchLabel: string;
  defaultSort: string;
  /** Groups shown as a switch above the table (for example meal, dish and diet types). */
  groups?: GroupDef[];
  groupParam?: string;
  columns: ColumnDef<T>[];
  fields: FieldDef[];
  emptyForm: Record<string, unknown>;
  toForm: (row: T) => Record<string, unknown>;
  toRequest: (values: Record<string, unknown>, group: string | null) => unknown;
  deleteMessage: (row: T) => string;
}

// The page is configured only by the "resource" value of its route.
export const ADMIN_RESOURCES: Record<string, AdminResource<{ id: number }>> = {
};
