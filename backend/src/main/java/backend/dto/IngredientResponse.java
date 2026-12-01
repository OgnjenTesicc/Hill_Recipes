package backend.dto;

import java.util.Comparator;
import java.util.List;

import backend.entity.Ingredient;
import backend.entity.IngredientType;

public record IngredientResponse(Long id, String name, Long categoryId, String categoryName, String unit,
        IngredientType type, String textColor, List<AllergenResponse> allergens) {

    public static IngredientResponse from(Ingredient ingredient) {
        List<AllergenResponse> allergens = ingredient.getAllergens().stream()
                .map(AllergenResponse::from)
                .sorted(Comparator.comparing(AllergenResponse::name))
                .toList();

        return new IngredientResponse(ingredient.getId(), ingredient.getName(),
                ingredient.getCategory().getId(), ingredient.getCategory().getName(),
                ingredient.getUnit(), ingredient.getType(), ingredient.getTextColor(), allergens);
    }
}
