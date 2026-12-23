
package backend.repository;

import static org.junit.jupiter.api.Assertions.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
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

@SpringBootTest
@Transactional
public class RecipeRepositoryIntegrationTest {

    @Autowired
    private RecipeRepository recipeRepository;

    @Autowired
    private EntityManager entityManager;

    private Ingredient usedIngredient;
    private Ingredient unusedIngredient;
    private Recipe recipe;

    @BeforeEach
    public void setUp() {

        String suffix = UUID.randomUUID().toString();

        User author = new User();
        author.setUsername("test-" + suffix);
        author.setEmail(suffix + "@example.com");
        author.setPasswordHash("test-password-hash");
        author.setActive(true);

        entityManager.persist(author);

        IngredientCategory category =
                new IngredientCategory();

        category.setName("Test category " + suffix);

        entityManager.persist(category);

        usedIngredient = createIngredient(
                "Used ingredient " + suffix, category);

        unusedIngredient = createIngredient(
                "Unused ingredient " + suffix, category);

        RecipeType mealType = createRecipeType(
                RecipeTypeKind.MEAL, suffix);

        RecipeType dishType = createRecipeType(
                RecipeTypeKind.DISH, suffix);

        RecipeType dietType = createRecipeType(
                RecipeTypeKind.DIET, suffix);

        recipe = new Recipe();

        recipe.setName("Test recipe");
        recipe.setAuthor(author);
        recipe.setMealType(mealType);
        recipe.setDishType(dishType);
        recipe.setDietType(dietType);
        recipe.setServings(2);
        recipe.setPreparationTime(30);
        recipe.setMainImagePath("test.png");
        recipe.setCreatedAt(LocalDateTime.now());

        RecipeIngredient recipeIngredient =
                new RecipeIngredient();

        recipeIngredient.setIngredient(usedIngredient);
        recipeIngredient.setQuantity(new BigDecimal("250.5"));

        recipe.addIngredient(recipeIngredient);

        recipeRepository.saveAndFlush(recipe);
    }

    private Ingredient createIngredient(
            String name,
            IngredientCategory category) {

        Ingredient ingredient = new Ingredient();

        ingredient.setName(name);
        ingredient.setCategory(category);
        ingredient.setUnit("g");
        ingredient.setType(IngredientType.GENERIC);

        entityManager.persist(ingredient);

        return ingredient;
    }

    private RecipeType createRecipeType(
            RecipeTypeKind kind,
            String suffix) {

        RecipeType type = new RecipeType();

        type.setKind(kind);
        type.setName("Test type " + suffix);

        entityManager.persist(type);

        return type;
    }

    @Test
    public void shouldFindIngredientUsedInRecipe() {

        entityManager.clear();

        assertTrue(
                recipeRepository
                        .existsByIngredients_Ingredient_Id(
                                usedIngredient.getId()));
    }

    @Test
    public void shouldNotFindUnusedIngredient() {

        entityManager.clear();

        assertFalse(
                recipeRepository
                        .existsByIngredients_Ingredient_Id(
                                unusedIngredient.getId()));
    }

    @Test
    public void shouldFindIngredientUsedInRemovedRecipe() {

        recipe.setRemoved(true);

        recipeRepository.saveAndFlush(recipe);

        entityManager.clear();

        assertTrue(
                recipeRepository
                        .existsByIngredients_Ingredient_Id(
                                usedIngredient.getId()));
    }

    @Test
    public void shouldNotFindNonExistingIngredient() {

        assertFalse(
                recipeRepository
                        .existsByIngredients_Ingredient_Id(-1L));
    }

    @Test
    public void shouldPersistIngredientQuantity() {

        Long recipeId = recipe.getId();

        entityManager.clear();

        Recipe savedRecipe = recipeRepository
                .findById(recipeId)
                .orElseThrow();

        assertEquals(
                1, savedRecipe.getIngredients().size());

        RecipeIngredient savedIngredient =
                savedRecipe.getIngredients().get(0);

        assertEquals(
                usedIngredient.getId(),
                savedIngredient.getIngredient().getId());

        assertEquals(
                0,
                new BigDecimal("250.5")
                        .compareTo(savedIngredient.getQuantity()));
    }

    // Recipe media, origin and story tests

    @Test
    public void shouldPersistRecipeOrigin() {

        recipe.setOriginCountry("Italy");
        recipe.setOriginRegion("Campania");
        recipe.setOriginCity("Naples");

        recipeRepository.saveAndFlush(recipe);

        Long recipeId = recipe.getId();

        entityManager.clear();

        Recipe savedRecipe = recipeRepository
                .findById(recipeId)
                .orElseThrow();

        assertEquals(
                "Italy", savedRecipe.getOriginCountry());

        assertEquals(
                "Campania", savedRecipe.getOriginRegion());

        assertEquals(
                "Naples", savedRecipe.getOriginCity());
    }

    @Test
    public void shouldPersistRecipeStory() {

        String story = "Traditional Neapolitan pizza.\n"
                + "A recipe passed down through generations.";

        recipe.setStory(story);

        recipeRepository.saveAndFlush(recipe);

        Long recipeId = recipe.getId();

        entityManager.clear();

        Recipe savedRecipe = recipeRepository
                .findById(recipeId)
                .orElseThrow();

        assertEquals(story, savedRecipe.getStory());
    }

    @Test
    public void shouldPersistLongRecipeStory() {

        String story = "a".repeat(10000);

        recipe.setStory(story);

        recipeRepository.saveAndFlush(recipe);

        Long recipeId = recipe.getId();

        entityManager.clear();

        Recipe savedRecipe = recipeRepository
                .findById(recipeId)
                .orElseThrow();

        assertEquals(story, savedRecipe.getStory());

        assertEquals(
                10000, savedRecipe.getStory().length());
    }

    @Test
    public void shouldPersistAdditionalImagesInOrder() {

        recipe.addAdditionalImage("first.png");
        recipe.addAdditionalImage("second.jpg");
        recipe.addAdditionalImage("third.png");

        recipeRepository.saveAndFlush(recipe);

        Long recipeId = recipe.getId();

        entityManager.clear();

        Recipe savedRecipe = recipeRepository
                .findById(recipeId)
                .orElseThrow();

        assertEquals(
                List.of(
                        "first.png",
                        "second.jpg",
                        "third.png"),
                savedRecipe.getAdditionalImages());

        assertEquals(
                "test.png",
                savedRecipe.getMainImagePath());
    }

    @Test
    public void shouldPersistUploadedVideoPath() {

        recipe.setVideoPath("recipe.mp4");

        recipeRepository.saveAndFlush(recipe);

        Long recipeId = recipe.getId();

        entityManager.clear();

        Recipe savedRecipe = recipeRepository
                .findById(recipeId)
                .orElseThrow();

        assertEquals(
                "recipe.mp4",
                savedRecipe.getVideoPath());

        assertNull(savedRecipe.getVideoUrl());
    }

    @Test
    public void shouldPersistExternalVideoLink() {

        recipe.setVideoUrl(
                "https://example.com/video.mp4");

        recipeRepository.saveAndFlush(recipe);

        Long recipeId = recipe.getId();

        entityManager.clear();

        Recipe savedRecipe = recipeRepository
                .findById(recipeId)
                .orElseThrow();

        assertEquals(
                "https://example.com/video.mp4",
                savedRecipe.getVideoUrl());

        assertNull(savedRecipe.getVideoPath());
    }

    @Test
    public void shouldPersistRecipeWithoutOptionalMedia() {

        Long recipeId = recipe.getId();

        entityManager.clear();

        Recipe savedRecipe = recipeRepository
                .findById(recipeId)
                .orElseThrow();

        assertNull(savedRecipe.getOriginCountry());
        assertNull(savedRecipe.getOriginRegion());
        assertNull(savedRecipe.getOriginCity());
        assertNull(savedRecipe.getStory());
        assertNull(savedRecipe.getVideoPath());
        assertNull(savedRecipe.getVideoUrl());

        assertTrue(
                savedRecipe.getAdditionalImages().isEmpty());
    }

    @Test
    public void shouldPreserveMediaAfterSoftDelete() {

        recipe.setOriginCountry("Italy");
        recipe.setStory("Traditional pizza.");
        recipe.setVideoPath("recipe.mp4");

        recipe.addAdditionalImage("first.png");
        recipe.addAdditionalImage("second.jpg");

        recipe.setRemoved(true);

        recipeRepository.saveAndFlush(recipe);

        Long recipeId = recipe.getId();

        entityManager.clear();

        assertTrue(
                recipeRepository
                        .findByIdAndRemovedFalse(recipeId)
                        .isEmpty());

        Recipe savedRecipe = recipeRepository
                .findById(recipeId)
                .orElseThrow();

        assertTrue(savedRecipe.isRemoved());

        assertEquals(
                "Italy",
                savedRecipe.getOriginCountry());

        assertEquals(
                "Traditional pizza.",
                savedRecipe.getStory());

        assertEquals(
                "recipe.mp4",
                savedRecipe.getVideoPath());

        assertEquals(
                List.of("first.png", "second.jpg"),
                savedRecipe.getAdditionalImages());
    }
}
