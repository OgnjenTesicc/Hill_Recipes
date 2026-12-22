package backend.dto;

import java.util.List;

/** A recipe compared with the ingredients that the user has. */
public record RecipeAnalysisResponse(
        RecipeResponse recipe,
        int missingCount,
        List<String> missingIngredients) {
}
