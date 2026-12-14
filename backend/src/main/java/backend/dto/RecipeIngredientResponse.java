package backend.dto;

import java.math.BigDecimal;

import backend.entity.IngredientType;

public record RecipeIngredientResponse(
        Long ingredientId,
        String name,
        BigDecimal quantity,
        String unit,
        IngredientType type,
        String textColor
) {
}