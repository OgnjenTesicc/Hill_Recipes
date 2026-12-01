package backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.LocalDateTime;
import java.util.List;

import org.junit.jupiter.api.Test;

import backend.dto.PreparableRecipeResponse;
import backend.dto.PreparableRecipesResponse;
import backend.dto.RecipeSummaryResponse;

class HomeRecipeServiceTest {

    private final HomeRecipeService service = new HomeRecipeService(LocalDateTime.of(2026, 12, 1, 12, 0));

    @Test
    void latestRecipesAreNewestFirstAndLimited() {
        List<RecipeSummaryResponse> latest = service.getLatest();

        assertEquals(HomeRecipeService.LIMIT, latest.size());
        for (int i = 1; i < latest.size(); i++) {
            assertTrue(latest.get(i - 1).createdAt().compareTo(latest.get(i).createdAt()) > 0);
        }
    }

    @Test
    void popularRecipesAreSortedByRating() {
        List<RecipeSummaryResponse> popular = service.getPopular();

        assertEquals(HomeRecipeService.LIMIT, popular.size());
        for (int i = 1; i < popular.size(); i++) {
            assertTrue(popular.get(i - 1).averageRating() >= popular.get(i).averageRating());
        }
    }

    @Test
    void preparableRecipesListMissingIngredientsFewestFirst() {
        PreparableRecipesResponse result = service.getPreparable(false);

        assertFalse(result.pantryEmpty());
        List<PreparableRecipeResponse> items = result.recipes();
        assertFalse(items.isEmpty());
        assertEquals("Palačinke", items.get(0).recipe().title());
        assertEquals(0, items.get(0).missingIngredients());
        for (int i = 1; i < items.size(); i++) {
            assertTrue(items.get(i - 1).missingIngredients() <= items.get(i).missingIngredients());
        }
        // Gulaš needs three ingredients that are not in the test pantry.
        assertTrue(items.stream().noneMatch(item -> item.recipe().title().equals("Gulaš")));
    }

    @Test
    void emptyPantryIsReportedInsteadOfAnEmptyList() {
        PreparableRecipesResponse result = service.getPreparable(true);

        assertTrue(result.pantryEmpty());
        assertTrue(result.recipes().isEmpty());
    }
}
