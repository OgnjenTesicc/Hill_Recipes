package backend.dto;

import java.util.List;

/**
 * Filters of the recipe search. All of them are optional: a missing time limit
 * is null and a missing list is empty. Time limits are in minutes.
 */
public record RecipeSearchFilters(
        String name,
        Integer minTime,
        Integer maxTime,
        List<Long> mealTypeIds,
        List<Long> dishTypeIds,
        List<Long> dietTypeIds,
        List<Long> withoutAllergenIds) {

    public RecipeSearchFilters {
        name = name == null ? "" : name.trim();
        mealTypeIds = mealTypeIds == null ? List.of() : mealTypeIds;
        dishTypeIds = dishTypeIds == null ? List.of() : dishTypeIds;
        dietTypeIds = dietTypeIds == null ? List.of() : dietTypeIds;
        withoutAllergenIds = withoutAllergenIds == null ? List.of() : withoutAllergenIds;
    }
}
