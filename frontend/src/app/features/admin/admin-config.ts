import { map, Observable } from 'rxjs';

import { AdminApiService } from './admin-api';
import {
  AdminAllergen,
  AdminIngredient,
  IngredientCategory,
  RecipeType,
} from './admin-models';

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

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

export const RECIPE_TYPES: AdminResource<RecipeType> = {
  path: 'recipe-types',
  title: 'Tipovi recepata',
  intro: 'Tipovi obroka, jela i ishrane koje korisnici biraju u receptima.',
  addLabel: 'Dodaj tip',
  addTitle: 'Novi tip',
  editTitle: 'Izmena tipa',
  searchLabel: 'Pretraga tipova',
  defaultSort: 'name',
  groups: [
    { value: 'MEAL', label: 'Tipovi obroka' },
    { value: 'DISH', label: 'Tipovi jela' },
    { value: 'DIET', label: 'Tipovi ishrane' },
  ],
  groupParam: 'kind',
  columns: [{ key: 'name', label: 'Naziv', sortKey: 'name', value: row => row.name }],
  fields: [{ key: 'name', label: 'Naziv', kind: 'text', required: true, maxLength: 100 }],
  emptyForm: { name: '' },
  toForm: row => ({ name: row.name }),
  toRequest: (values, group) => ({ kind: group, name: text(values['name']) }),
  deleteMessage: row => `Da li sigurno želite da obrišete tip „${row.name}“?`,
};

export const INGREDIENT_CATEGORIES: AdminResource<IngredientCategory> = {
  path: 'ingredient-categories',
  title: 'Kategorije namirnica',
  intro: 'Kategorije služe za grupisanje namirnica i filtriranje u pretrazi.',
  addLabel: 'Dodaj kategoriju',
  addTitle: 'Nova kategorija',
  editTitle: 'Izmena kategorije',
  searchLabel: 'Pretraga kategorija',
  defaultSort: 'name',
  columns: [{ key: 'name', label: 'Naziv', sortKey: 'name', value: row => row.name }],
  fields: [{ key: 'name', label: 'Naziv', kind: 'text', required: true, maxLength: 100 }],
  emptyForm: { name: '' },
  toForm: row => ({ name: row.name }),
  toRequest: values => ({ name: text(values['name']) }),
  deleteMessage: row => `Da li sigurno želite da obrišete kategoriju „${row.name}“?`,
};

export const ALLERGENS: AdminResource<AdminAllergen> = {
  path: 'allergens',
  title: 'Alergeni',
  intro: 'Alergeni se povezuju sa namirnicama, a recepti ih prikazuju automatski.',
  addLabel: 'Dodaj alergen',
  addTitle: 'Novi alergen',
  editTitle: 'Izmena alergena',
  searchLabel: 'Pretraga alergena',
  defaultSort: 'name',
  columns: [
    { key: 'name', label: 'Naziv', sortKey: 'name', value: row => row.name },
    { key: 'description', label: 'Opis', sortKey: 'description', value: row => row.description ?? '' },
  ],
  fields: [
    { key: 'name', label: 'Naziv', kind: 'text', required: true, maxLength: 100 },
    { key: 'description', label: 'Opis', kind: 'textarea', maxLength: 500 },
  ],
  emptyForm: { name: '', description: '' },
  toForm: row => ({ name: row.name, description: row.description ?? '' }),
  toRequest: values => ({ name: text(values['name']), description: text(values['description']) || null }),
  deleteMessage: row => `Da li sigurno želite da obrišete alergen „${row.name}“?`,
};

const DEFAULT_COLOR = '#b23a1c';

export const INGREDIENTS: AdminResource<AdminIngredient> = {
  path: 'ingredients',
  title: 'Namirnice',
  intro: 'Namirnice se koriste u receptima, evidenciji, listama za kupovinu i pretrazi.',
  addLabel: 'Dodaj namirnicu',
  addTitle: 'Nova namirnica',
  editTitle: 'Izmena namirnice',
  searchLabel: 'Pretraga namirnica',
  defaultSort: 'name',
  columns: [
    {
      key: 'name',
      label: 'Naziv',
      sortKey: 'name',
      value: row => row.name,
      color: row => (row.type === 'BRANDED' ? row.textColor : null),
    },
    { key: 'category', label: 'Kategorija', sortKey: 'category.name', value: row => row.categoryName },
    { key: 'unit', label: 'Merna jedinica', sortKey: 'unit', value: row => row.unit },
    {
      key: 'type',
      label: 'Tip',
      sortKey: 'type',
      value: row => (row.type === 'BRANDED' ? 'Brendirana' : 'Generička'),
    },
    {
      key: 'allergens',
      label: 'Alergeni',
      value: () => '',
      chips: row => row.allergens.map(allergen => allergen.name),
    },
  ],
  fields: [
    { key: 'name', label: 'Naziv', kind: 'text', required: true, maxLength: 100 },
    {
      key: 'categoryId',
      label: 'Kategorija',
      kind: 'select',
      required: true,
      loadOptions: api =>
        api
          .list<IngredientCategory>('ingredient-categories')
          .pipe(map(categories => categories.map(c => ({ value: c.id, label: c.name })))),
    },
    {
      key: 'unit',
      label: 'Merna jedinica',
      kind: 'text',
      required: true,
      maxLength: 30,
      hint: 'Na primer g, kg, ml, l, kom',
    },
    {
      key: 'type',
      label: 'Tip',
      kind: 'select',
      required: true,
      options: [
        { value: 'GENERIC', label: 'Generička' },
        { value: 'BRANDED', label: 'Brendirana' },
      ],
    },
    {
      key: 'textColor',
      label: 'Boja teksta brendirane namirnice',
      kind: 'color',
      visibleWhen: values => values['type'] === 'BRANDED',
    },
    {
      key: 'allergenIds',
      label: 'Alergeni',
      kind: 'multiselect',
      loadOptions: api =>
        api
          .list<AdminAllergen>('allergens')
          .pipe(map(allergens => allergens.map(a => ({ value: a.id, label: a.name })))),
    },
  ],
  emptyForm: { name: '', categoryId: null, unit: '', type: 'GENERIC', textColor: DEFAULT_COLOR, allergenIds: [] },
  toForm: row => ({
    name: row.name,
    categoryId: row.categoryId,
    unit: row.unit,
    type: row.type,
    textColor: row.textColor ?? DEFAULT_COLOR,
    allergenIds: row.allergens.map(allergen => allergen.id),
  }),
  toRequest: values => ({
    name: text(values['name']),
    categoryId: values['categoryId'],
    unit: text(values['unit']),
    type: values['type'],
    textColor: values['type'] === 'BRANDED' ? values['textColor'] : null,
    allergenIds: Array.isArray(values['allergenIds']) ? values['allergenIds'] : [],
  }),
  deleteMessage: row => `Da li sigurno želite da obrišete namirnicu „${row.name}“?`,
};

// The page is configured only by the "resource" value of its route.
export const ADMIN_RESOURCES: Record<string, AdminResource<{ id: number }>> = {
  'recipe-types': RECIPE_TYPES as AdminResource<{ id: number }>,
  'ingredient-categories': INGREDIENT_CATEGORIES as AdminResource<{ id: number }>,
  allergens: ALLERGENS as AdminResource<{ id: number }>,
  ingredients: INGREDIENTS as AdminResource<{ id: number }>,
};
