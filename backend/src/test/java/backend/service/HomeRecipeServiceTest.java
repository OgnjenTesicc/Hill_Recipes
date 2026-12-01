package backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.LocalDateTime;
import java.util.List;

import org.junit.jupiter.api.Test;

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
}
