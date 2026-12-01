package backend.dto;

public record RecipeSummaryResponse(
        Long id,
        String title,
        String description,
        int preparationTime,
        int servings,
        String imageUrl,
        String authorUsername,
        String recipeType,
        String diet,
        Double averageRating,
        int ratingCount,
        String createdAt) {
}
