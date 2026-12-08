package backend.dto;

import java.time.LocalDateTime;

public record RecipeResponse(
        Long id,
        String name,
        String authorUsername,
        Long mealTypeId,
        Long dishTypeId,
        Long dietTypeId,
        int servings,
        int preparationTime,
        String mainImageUrl,
        String authorRegion,
        LocalDateTime createdAt
) {
}