package backend.repository;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.transaction.annotation.Transactional;

import backend.entity.Ingredient;
import backend.entity.IngredientCategory;
import backend.entity.IngredientType;
import backend.entity.Recipe;
import backend.entity.RecipeIngredient;
import backend.entity.RecipeType;
import backend.entity.RecipeTypeKind;
import backend.entity.User;
import jakarta.persistence.EntityManager;

/**
 * Runs the real queries of the analysis. The other recipes in the database are
 * marked as removed inside the transaction of the test, which is rolled back.
 */
@SpringBootTest
@Transactional
public class RecipeAnalysisIntegrationTest {

    @Autowired
    private RecipeAnalysisRepository recipeAnalysisRepository;

    @Autowired
    private EntityManager entityManager;

    private String suffix;
    private User author;
    private RecipeType mealType;
    private RecipeType dishType;
    private RecipeType dietType;

    private Ingredient flour;
    private Ingredient milk;
    private Ingredient eggs;
    private Ingredient salt;

    private Recipe bread;
    private Recipe pancakes;
    private Recipe cake;

    @BeforeEach
    public void setUp() {
        entityManager.createQuery("update Recipe r set r.removed = true").executeUpdate();

        suffix = UUID.randomUUID().toString();

        author = new User();
        author.setUsername("test-" + suffix);
        author.setEmail(suffix + "@example.com");
        author.setPasswordHash("test-password-hash");
        author.setActive(true);
        entityManager.persist(author);

        mealType = type(RecipeTypeKind.MEAL);
        dishType = type(RecipeTypeKind.DISH);
        dietType = type(RecipeTypeKind.DIET);

        IngredientCategory category = new IngredientCategory();
        category.setName("Category " + suffix);
        entityManager.persist(category);

        flour = ingredient("flour", category);
        milk = ingredient("milk", category);
        eggs = ingredient("eggs", category);
        salt = ingredient("salt", category);

        bread = recipe("Bread", 1, flour, salt);
        pancakes = recipe("Pancakes", 2, flour, milk, eggs);
        cake = recipe("Cake", 3, flour, milk, eggs, salt);
        recipe("No ingredients", 4);
        recipe("Removed", 5, flour).setRemoved(true);

        entityManager.flush();
        entityManager.clear();
    }

    private RecipeType type(RecipeTypeKind kind) {
        RecipeType type = new RecipeType();
        type.setKind(kind);
        type.setName("Type " + suffix);
        entityManager.persist(type);
        return type;
    }

    private Ingredient ingredient(String name, IngredientCategory category) {
        Ingredient ingredient = new Ingredient();
        ingredient.setName(name + " " + suffix);
        ingredient.setCategory(category);
        ingredient.setUnit("g");
        ingredient.setType(IngredientType.GENERIC);
        entityManager.persist(ingredient);
        return ingredient;
    }

    private Recipe recipe(String name, int day, Ingredient... ingredients) {
        Recipe recipe = new Recipe();
        recipe.setName(name);
        recipe.setAuthor(author);
        recipe.setMealType(mealType);
        recipe.setDishType(dishType);
        recipe.setDietType(dietType);
        recipe.setServings(2);
        recipe.setPreparationTime(30);
        recipe.setMainImagePath("test.png");
        recipe.setCreatedAt(LocalDateTime.of(2026, 12, day, 10, 0));

        for (Ingredient ingredient : ingredients) {
            RecipeIngredient used = new RecipeIngredient();
            used.setIngredient(ingredient);
            used.setQuantity(new BigDecimal("100"));
            recipe.addIngredient(used);
        }

        entityManager.persist(recipe);
        return recipe;
    }

    private Page<Long> find(int maxMissing, int page, int size, Ingredient... available) {
        Set<Long> ids = Arrays.stream(available).map(Ingredient::getId).collect(Collectors.toSet());
        return recipeAnalysisRepository.findIdsByMissingIngredients(ids, maxMissing, PageRequest.of(page, size));
    }

    @Test
    public void onlyRecipesWithAllIngredientsAreFoundWhenNothingMayBeMissing() {
        Page<Long> found = find(0, 0, 10, flour, milk, eggs);

        assertEquals(List.of(pancakes.getId()), found.getContent());
        assertEquals(1, found.getTotalElements());
    }

    @Test
    public void recipesWithTheFewestMissingIngredientsComeFirst() {
        // Pancakes lack nothing, bread and cake lack salt and the cake is newer.
        assertEquals(List.of(pancakes.getId(), cake.getId(), bread.getId()),
                find(1, 0, 10, flour, milk, eggs).getContent());
    }

    @Test
    public void theLimitIsIncluded() {
        // With flour only: bread lacks 1, pancakes 2 and cake 3.
        assertEquals(List.of(bread.getId(), pancakes.getId()), find(2, 0, 10, flour).getContent());
        assertEquals(List.of(bread.getId(), pancakes.getId(), cake.getId()), find(3, 0, 10, flour).getContent());
    }

    @Test
    public void resultsAreSplitIntoPages() {
        Page<Long> first = find(3, 0, 2, flour);
        Page<Long> second = find(3, 1, 2, flour);

        assertEquals(List.of(bread.getId(), pancakes.getId()), first.getContent());
        assertEquals(3, first.getTotalElements());
        assertEquals(2, first.getTotalPages());
        assertEquals(List.of(cake.getId()), second.getContent());
    }

    @Test
    public void recipesAreLoadedWithTheirIngredients() {
        List<Recipe> recipes = recipeAnalysisRepository.findWithIngredients(List.of(cake.getId(), bread.getId()));

        assertEquals(2, recipes.size());
        for (Recipe recipe : recipes) {
            int expected = recipe.getId().equals(cake.getId()) ? 4 : 2;
            assertEquals(expected, recipe.getIngredients().size());
        }
    }
}
