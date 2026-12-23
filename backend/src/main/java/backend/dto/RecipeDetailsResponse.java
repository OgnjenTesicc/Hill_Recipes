package backend.dto;

import java.time.LocalDateTime;
import java.util.List;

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
        LocalDateTime createdAt,
        List<RecipeIngredientResponse> ingredients,
        List<AllergenResponse> allergens,
        String originCountry,
        String originRegion,
        String originCity,
        String story,
        List<String> additionalImageUrls,
        String videoUrl,
        String uploadedVideoUrl,
        List<RecipeStepResponse> steps,
        Long mealTypeId,
        Long dishTypeId,
        Long dietTypeId
) {
}