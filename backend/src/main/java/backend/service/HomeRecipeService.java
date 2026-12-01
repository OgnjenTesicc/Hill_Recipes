package backend.service;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Set;

import org.springframework.stereotype.Service;

import backend.dto.PreparableRecipeResponse;
import backend.dto.PreparableRecipesResponse;
import backend.dto.RecipeSummaryResponse;

/**
 * Home screen recipes (S2-7b, S2-7c).
 *
 * Recipes, ratings and the user's ingredient inventory do not exist yet, so this
 * service works on in-memory TEST DATA. When the real entities arrive, only the
 * data source below needs to change; controller, DTOs and the client stay the same.
 */
@Service
public class HomeRecipeService {

    static final int LIMIT = 4;
    static final int PREPARABLE_LIMIT = 6;
    static final int MAX_MISSING = 2;

    /** Test recipe: summary data plus the ingredient names it needs. */
    record TestRecipe(RecipeSummaryResponse summary, Set<String> ingredients) {
    }

    /** Test inventory used for every regular user. Administrators get an empty one. */
    static final Set<String> TEST_PANTRY = Set.of(
            "Jaja", "Mleko", "Brašno", "So", "Sir", "Paradajz", "Ulje", "Pasta", "Slanina");

    private final List<TestRecipe> recipes;

    public HomeRecipeService() {
        this(LocalDateTime.now());
    }

    HomeRecipeService(LocalDateTime now) {
        this.recipes = List.of(
                recipe(1, "Palačinke", "Tanke palačinke sa jajima i mlekom.", 25, 4, "Palačinke", "Vegetarijansko",
                        "marija", 4.8, 42, now.minusDays(1), Set.of("Jaja", "Mleko", "Brašno", "So")),
                recipe(2, "Špagete karbonara", "Pasta sa jajima, sirom i slaninom.", 25, 2, "Pasta", "Mrsno",
                        "marija", 4.6, 35, now.minusDays(2), Set.of("Pasta", "Jaja", "Sir", "Slanina")),
                recipe(3, "Pileća salata", "Sveža salata sa grilovanim pilećim filetom.", 30, 3, "Salata", "Mrsno",
                        "petar", 4.1, 12, now.minusDays(3), Set.of("Piletina", "Zelena salata", "Paradajz")),
                recipe(4, "Sirnica", "Domaća pita sa sirom.", 60, 6, "Pita", "Vegetarijansko",
                        "jelena", 4.7, 28, now.minusDays(4), Set.of("Kore za pitu", "Sir", "Jaja", "Mleko")),
                recipe(5, "Omlet sa sirom", "Brz doručak za jednu osobu.", 10, 1, "Doručak", "Vegetarijansko",
                        "petar", 3.9, 8, now.minusDays(5), Set.of("Jaja", "Sir", "So", "Ulje")),
                recipe(6, "Gulaš", "Gust gulaš od junetine sa paprikom.", 120, 5, "Gulaš", "Mrsno",
                        "jelena", 4.9, 51, now.minusDays(6), Set.of("Junetina", "Luk", "Paprika", "Ulje")),
                recipe(7, "Pasta sa paradajzom", "Jednostavna pasta u sosu od paradajza.", 20, 2, "Pasta", "Posno",
                        "marija", 4.3, 19, now.minusDays(7), Set.of("Pasta", "Paradajz", "Ulje", "So")),
                recipe(8, "Proja", "Kukuruzni hleb sa sirom.", 45, 6, "Pekarski", "Vegetarijansko",
                        "petar", 4.0, 6, now.minusDays(8), Set.of("Kukuruzno brašno", "Sir", "Jaja", "Mleko")));
    }

    public List<RecipeSummaryResponse> getLatest() {
        return recipes.stream()
                .map(TestRecipe::summary)
                .sorted(Comparator.comparing(RecipeSummaryResponse::createdAt).reversed())
                .limit(LIMIT)
                .toList();
    }

    public List<RecipeSummaryResponse> getPopular() {
        // TODO: use real ratings of the last 30 days when rating is implemented.
        return recipes.stream()
                .map(TestRecipe::summary)
                .sorted(Comparator.comparing(RecipeSummaryResponse::averageRating).reversed()
                        .thenComparing(Comparator.comparingInt(RecipeSummaryResponse::ratingCount).reversed()))
                .limit(LIMIT)
                .toList();
    }

    public PreparableRecipesResponse getPreparable(boolean administrator) {
        // TODO: read the real ingredient inventory of the logged-in user when it exists.
        Set<String> pantry = administrator ? Set.of() : TEST_PANTRY;

        if (pantry.isEmpty()) {
            return new PreparableRecipesResponse(true, List.of());
        }

        List<PreparableRecipeResponse> preparable = recipes.stream()
                .map(recipe -> new PreparableRecipeResponse(recipe.summary(), missing(recipe, pantry)))
                .filter(item -> item.missingIngredients() <= MAX_MISSING)
                .sorted(Comparator.comparingInt(PreparableRecipeResponse::missingIngredients)
                        .thenComparing(item -> item.recipe().createdAt(), Comparator.reverseOrder()))
                .limit(PREPARABLE_LIMIT)
                .toList();

        return new PreparableRecipesResponse(false, preparable);
    }

    private static int missing(TestRecipe recipe, Set<String> pantry) {
        return (int) recipe.ingredients().stream().filter(name -> !pantry.contains(name)).count();
    }

    private static TestRecipe recipe(long id, String title, String description, int minutes, int servings,
            String type, String diet, String author, double rating, int ratingCount, LocalDateTime createdAt,
            Set<String> ingredients) {
        RecipeSummaryResponse summary = new RecipeSummaryResponse(id, title, description, minutes, servings,
                null, author, type, diet, rating, ratingCount, createdAt.toString());
        return new TestRecipe(summary, ingredients);
    }
}
