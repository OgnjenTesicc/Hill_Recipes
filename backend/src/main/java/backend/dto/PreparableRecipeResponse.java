package backend.dto;

public record PreparableRecipeResponse(
        RecipeSummaryResponse recipe,
        int missingIngredients) {
}
