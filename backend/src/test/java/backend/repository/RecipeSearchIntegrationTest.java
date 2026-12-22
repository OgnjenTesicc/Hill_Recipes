package backend.repository;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import backend.dto.RecipeResponse;
import backend.dto.RecipeSearchFilters;
import backend.entity.Allergen;
import backend.entity.Ingredient;
import backend.entity.IngredientCategory;
import backend.entity.IngredientType;
import backend.entity.Recipe;
import backend.entity.RecipeIngredient;
import backend.entity.RecipeType;
import backend.entity.RecipeTypeKind;
import backend.entity.User;
import backend.service.RecipeSearchService;
import jakarta.persistence.EntityManager;

/**
 * Runs the real search query. Every recipe of the test has a unique text in
 * its name, so the recipes that are already in the database do not matter.
 */
@SpringBootTest
@Transactional
public class RecipeSearchIntegrationTest {

    @Autowired
    private RecipeSearchService recipeSearchService;

    @Autowired
    private EntityManager entityManager;

    private String suffix;
    private User author;

    private RecipeType breakfast;
    private RecipeType dinner;
    private RecipeType sandwich;
    private RecipeType soup;
    private RecipeType fasting;
    private RecipeType regular;

    private Allergen peanuts;
    private Allergen milk;

    @BeforeEach
    public void setUp() {
        suffix = UUID.randomUUID().toString();

        author = new User();
        author.setUsername("test-" + suffix);
        author.setEmail(suffix + "@example.com");
        author.setPasswordHash("test-password-hash");
        author.setActive(true);
        entityManager.persist(author);

        breakfast = type(RecipeTypeKind.MEAL, "breakfast");
        dinner = type(RecipeTypeKind.MEAL, "dinner");
        sandwich = type(RecipeTypeKind.DISH, "sandwich");
        soup = type(RecipeTypeKind.DISH, "soup");
        fasting = type(RecipeTypeKind.DIET, "fasting");
        regular = type(RecipeTypeKind.DIET, "regular");

        peanuts = allergen("peanuts");
        milk = allergen("milk");

        IngredientCategory category = new IngredientCategory();
        category.setName("Category " + suffix);
        entityManager.persist(category);

        Ingredient bread = ingredient("bread", category);
        Ingredient peanutButter = ingredient("peanut butter", category, peanuts);
        Ingredient cheese = ingredient("cheese", category, milk);

        recipe("Plain sandwich", breakfast, sandwich, fasting, 10, bread);
        recipe("Peanut sandwich", breakfast, sandwich, fasting, 15, bread, peanutButter);
        recipe("Cheese sandwich", dinner, sandwich, regular, 20, bread, cheese);
        recipe("Slow soup", dinner, soup, fasting, 90, bread);
        recipe("Removed sandwich", breakfast, sandwich, fasting, 10, bread).setRemoved(true);

        entityManager.flush();
        entityManager.clear();
    }

    private RecipeType type(RecipeTypeKind kind, String name) {
        RecipeType type = new RecipeType();
        type.setKind(kind);
        type.setName(name + " " + suffix);
        entityManager.persist(type);
        return type;
    }

    private Allergen allergen(String name) {
        Allergen allergen = new Allergen();
        allergen.setName(name + " " + suffix);
        entityManager.persist(allergen);
        return allergen;
    }

    private Ingredient ingredient(String name, IngredientCategory category, Allergen... allergens) {
        Ingredient ingredient = new Ingredient();
        ingredient.setName(name + " " + suffix);
        ingredient.setCategory(category);
        ingredient.setUnit("g");
        ingredient.setType(IngredientType.GENERIC);
        ingredient.setAllergens(new HashSet<>(Set.of(allergens)));
        entityManager.persist(ingredient);
        return ingredient;
    }

    private Recipe recipe(String name, RecipeType meal, RecipeType dish, RecipeType diet, int minutes,
            Ingredient... ingredients) {
        Recipe recipe = new Recipe();
        recipe.setName(name + " " + suffix);
        recipe.setAuthor(author);
        recipe.setMealType(meal);
        recipe.setDishType(dish);
        recipe.setDietType(diet);
        recipe.setServings(2);
        recipe.setPreparationTime(minutes);
        recipe.setMainImagePath("test.png");
        recipe.setCreatedAt(LocalDateTime.now());

        for (Ingredient ingredient : ingredients) {
            RecipeIngredient used = new RecipeIngredient();
            used.setIngredient(ingredient);
            used.setQuantity(new BigDecimal("100"));
            recipe.addIngredient(used);
        }

        entityManager.persist(recipe);
        return recipe;
    }

    /** Names of the found recipes without the unique text, in alphabetical order. */
    private List<String> search(String text, Integer minTime, Integer maxTime, List<RecipeType> meals,
            List<RecipeType> dishes, List<RecipeType> diets, List<Allergen> without) {
        RecipeSearchFilters filters = new RecipeSearchFilters(
                text + suffix, minTime, maxTime,
                meals.stream().map(RecipeType::getId).toList(),
                dishes.stream().map(RecipeType::getId).toList(),
                diets.stream().map(RecipeType::getId).toList(),
                without.stream().map(Allergen::getId).toList());

        return recipeSearchService.search(filters, 0, 50).content().stream()
                .map(RecipeResponse::name)
                .map(name -> name.replace(" " + suffix, ""))
                .sorted()
                .toList();
    }

    @Test
    public void withoutFiltersAllRecipesThatAreNotRemovedAreFound() {
        assertEquals(List.of("Cheese sandwich", "Peanut sandwich", "Plain sandwich", "Slow soup"),
                search("", null, null, List.of(), List.of(), List.of(), List.of()));
    }

    @Test
    public void nameIsFoundInAnyLetterCase() {
        assertEquals(List.of("Slow soup"),
                search("SLOW SOUP ", null, null, List.of(), List.of(), List.of(), List.of()));
    }

    @Test
    public void specialSignsInTheNameAreOrdinaryText() {
        assertEquals(List.of(), search("%", null, null, List.of(), List.of(), List.of(), List.of()));
        assertEquals(List.of(), search("_", null, null, List.of(), List.of(), List.of(), List.of()));
    }

    @Test
    public void timeLimitsAreIncluded() {
        assertEquals(List.of("Cheese sandwich", "Peanut sandwich"),
                search("", 15, 20, List.of(), List.of(), List.of(), List.of()));
        assertEquals(List.of("Slow soup"),
                search("", 21, null, List.of(), List.of(), List.of(), List.of()));
        assertEquals(List.of("Plain sandwich"),
                search("", null, 10, List.of(), List.of(), List.of(), List.of()));
    }

    @Test
    public void everyTypeFilterChecksItsOwnType() {
        assertEquals(List.of("Peanut sandwich", "Plain sandwich"),
                search("", null, null, List.of(breakfast), List.of(), List.of(), List.of()));
        assertEquals(List.of("Slow soup"),
                search("", null, null, List.of(), List.of(soup), List.of(), List.of()));
        assertEquals(List.of("Cheese sandwich"),
                search("", null, null, List.of(), List.of(), List.of(regular), List.of()));
    }

    @Test
    public void severalValuesOfOneFilterFindRecipesWithAnyOfThem() {
        assertEquals(List.of("Cheese sandwich", "Peanut sandwich", "Plain sandwich", "Slow soup"),
                search("", null, null, List.of(), List.of(sandwich, soup), List.of(), List.of()));
    }

    @Test
    public void onlyRecipesWithoutTheChosenAllergensAreFound() {
        assertEquals(List.of("Cheese sandwich", "Plain sandwich", "Slow soup"),
                search("", null, null, List.of(), List.of(), List.of(), List.of(peanuts)));
        assertEquals(List.of("Plain sandwich", "Slow soup"),
                search("", null, null, List.of(), List.of(), List.of(), List.of(peanuts, milk)));
    }

    @Test
    public void allFiltersWorkTogether() {
        // sandwich + fasting + breakfast + up to 30 minutes + without peanuts
        assertEquals(List.of("Plain sandwich"),
                search("sandwich ", null, 30, List.of(breakfast), List.of(sandwich), List.of(fasting),
                        List.of(peanuts)));
    }

    @Test
    public void recipeThatFailsOneOfTheFiltersIsNotFound() {
        assertEquals(List.of(),
                search("", null, 30, List.of(breakfast), List.of(soup), List.of(fasting), List.of()));
    }
}
