package backend.dto;

import backend.entity.IngredientCategory;

public record CategoryResponse(Long id, String name) {

    public static CategoryResponse from(IngredientCategory category) {
        return new CategoryResponse(category.getId(), category.getName());
    }
}
