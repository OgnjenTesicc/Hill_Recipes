package backend.dto;

import backend.entity.RecipeType;
import backend.entity.RecipeTypeKind;

public record RecipeTypeResponse(Long id, RecipeTypeKind kind, String name) {

    public static RecipeTypeResponse from(RecipeType type) {
        return new RecipeTypeResponse(type.getId(), type.getKind(), type.getName());
    }
}
