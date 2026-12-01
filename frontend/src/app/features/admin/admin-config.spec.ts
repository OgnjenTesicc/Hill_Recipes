import { ALLERGENS, INGREDIENTS, INGREDIENT_CATEGORIES, RECIPE_TYPES } from './admin-config';

describe('admin config', () => {
  it('builds the recipe type request with the selected group', () => {
    expect(RECIPE_TYPES.toRequest({ name: '  Doručak ' }, 'MEAL')).toEqual({ kind: 'MEAL', name: 'Doručak' });
  });

  it('trims the category name', () => {
    expect(INGREDIENT_CATEGORIES.toRequest({ name: ' Mlečni ' }, null)).toEqual({ name: 'Mlečni' });
  });

  it('sends an empty allergen description as null', () => {
    expect(ALLERGENS.toRequest({ name: 'Gluten', description: '  ' }, null)).toEqual({
      name: 'Gluten',
      description: null,
    });
  });

  it('keeps the text color only for branded ingredients', () => {
    const base = { name: 'Vegeta', categoryId: 1, unit: 'g', textColor: '#112233', allergenIds: [2] };
    expect(INGREDIENTS.toRequest({ ...base, type: 'BRANDED' }, null)).toMatchObject({ textColor: '#112233' });
    expect(INGREDIENTS.toRequest({ ...base, type: 'GENERIC' }, null)).toMatchObject({ textColor: null });
  });

  it('shows the color field only for branded ingredients', () => {
    const colorField = INGREDIENTS.fields.find(field => field.key === 'textColor');
    expect(colorField?.visibleWhen?.({ type: 'BRANDED' })).toBe(true);
    expect(colorField?.visibleWhen?.({ type: 'GENERIC' })).toBe(false);
  });
});
