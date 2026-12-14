package backend.dto;

import java.time.LocalDateTime;

public record RecipeDetailsResponse(
        Long id,
        String name,
        String authorUsername,
        String mealType,
        String dishType,
        String dietType,
        int servings,
        int preparationTime,
        String mainImageUrl,
        String authorRegion,
        LocalDateTime createdAt
) {
}