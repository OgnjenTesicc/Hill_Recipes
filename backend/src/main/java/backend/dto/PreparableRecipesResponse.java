package backend.dto;

import java.util.List;

public record PreparableRecipesResponse(
        boolean pantryEmpty,
        List<PreparableRecipeResponse> recipes) {
}
