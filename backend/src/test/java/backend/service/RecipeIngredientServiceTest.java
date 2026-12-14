
package backend.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;

import backend.dto.CreateRecipeRequest;
import backend.dto.RecipeDetailsResponse;
import backend.dto.RecipeIngredientRequest;
import backend.dto.RecipeIngredientResponse;
import backend.entity.Allergen;
import backend.entity.Ingredient;
import backend.entity.IngredientType;
import backend.entity.Recipe;
import backend.entity.RecipeIngredient;
import backend.entity.RecipeType;
import backend.entity.RecipeTypeKind;
import backend.entity.User;
import backend.repository.IngredientRepository;
import backend.repository.RecipeRepository;
import backend.repository.RecipeTypeRepository;
import backend.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
public class RecipeIngredientServiceTest {

    @Mock
    private RecipeRepository recipeRepository;

    @Mock
    private RecipeTypeRepository recipeTypeRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private RecipeImageService recipeImageService;

    @Mock
    private IngredientRepository ingredientRepository;

    @InjectMocks
    private RecipeService recipeService;

    private User author;
    private CreateRecipeRequest request;
    private MockMultipartFile image;

    @BeforeEach
    public void setUp() {

        author = new User();
        author.setId(1L);
        author.setUsername("testuser");
        author.setActive(true);
        author.setRegion("Vojvodina");

        request = new CreateRecipeRequest();
        request.setName("Pancakes");
        request.setMealTypeId(1L);
        request.setDishTypeId(2L);
        request.setDietTypeId(3L);
        request.setServings(4);
        request.setPreparationTime(30);

        image = new MockMultipartFile(
                "image",
                "recipe.png",
                "image/png",
                new byte[] {1, 2, 3});
    }

    private RecipeType createType(
            Long id, RecipeTypeKind kind) {

        RecipeType type = new RecipeType();
        type.setId(id);
        type.setKind(kind);
        type.setName(kind.name());

        return type;
    }

    private Ingredient createIngredient(
            Long id,
            String name,
            String unit) {

        Ingredient ingredient = new Ingredient();
        ingredient.setId(id);
        ingredient.setName(name);
        ingredient.setUnit(unit);
        ingredient.setType(IngredientType.GENERIC);

        return ingredient;
    }

    private Allergen createAllergen(
            Long id, String name) {

        Allergen allergen = new Allergen();
        allergen.setId(id);
        allergen.setName(name);

        return allergen;
    }

    private RecipeIngredientRequest createIngredientRequest(
            Long ingredientId, String quantity) {

        RecipeIngredientRequest ingredientRequest =
                new RecipeIngredientRequest();

        ingredientRequest.setIngredientId(ingredientId);

        if (quantity != null) {
            ingredientRequest.setQuantity(
                    new BigDecimal(quantity));
        }

        return ingredientRequest;
    }

    private void mockValidRecipeData() {

        when(userRepository.findByUsername("testuser"))
                .thenReturn(Optional.of(author));

        when(recipeTypeRepository.findById(1L))
                .thenReturn(Optional.of(
                        createType(1L, RecipeTypeKind.MEAL)));

        when(recipeTypeRepository.findById(2L))
                .thenReturn(Optional.of(
                        createType(2L, RecipeTypeKind.DISH)));

        when(recipeTypeRepository.findById(3L))
                .thenReturn(Optional.of(
                        createType(3L, RecipeTypeKind.DIET)));
    }

    private Recipe createTestRecipe() {

        Recipe recipe = new Recipe();

        recipe.setId(10L);
        recipe.setName("Pancakes");
        recipe.setAuthor(author);
        recipe.setMealType(
                createType(1L, RecipeTypeKind.MEAL));
        recipe.setDishType(
                createType(2L, RecipeTypeKind.DISH));
        recipe.setDietType(
                createType(3L, RecipeTypeKind.DIET));
        recipe.setServings(4);
        recipe.setPreparationTime(30);
        recipe.setMainImagePath("recipe.png");
        recipe.setAuthorRegion("Vojvodina");
        recipe.setCreatedAt(LocalDateTime.now());

        return recipe;
    }

    private void addIngredient(
            Recipe recipe,
            Ingredient ingredient,
            String quantity) {

        RecipeIngredient recipeIngredient =
                new RecipeIngredient();

        recipeIngredient.setIngredient(ingredient);

        if (quantity != null) {
            recipeIngredient.setQuantity(
                    new BigDecimal(quantity));
        }

        recipe.addIngredient(recipeIngredient);
    }

    private Recipe saveRecipeAndCapture() {

        when(recipeImageService.saveImage(image))
                .thenReturn("recipe.png");

        when(recipeRepository.save(any(Recipe.class)))
                .thenAnswer(invocation ->
                        invocation.getArgument(0));

        TransactionSynchronizationManager.initSynchronization();

        try {

            recipeService.createRecipe(
                    "testuser", request, image);

            ArgumentCaptor<Recipe> captor =
                    ArgumentCaptor.forClass(Recipe.class);

            verify(recipeRepository).save(captor.capture());

            return captor.getValue();

        } finally {

            TransactionSynchronizationManager
                    .clearSynchronization();
        }
    }

    private void assertInvalidIngredientRequest(
            String expectedMessage) {

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeService.createRecipe(
                        "testuser", request, image));

        assertEquals(
                HttpStatus.BAD_REQUEST,
                exception.getStatusCode());

        assertEquals(
                expectedMessage,
                exception.getReason());

        verify(recipeRepository, never()).save(any());
        verifyNoInteractions(recipeImageService);
    }

    @Test
    public void createRecipeWithIngredientsSuccessfully() {

        mockValidRecipeData();

        Ingredient flour =
                createIngredient(1L, "Flour", "g");

        Ingredient milk =
                createIngredient(2L, "Milk", "ml");

        when(ingredientRepository.findById(1L))
                .thenReturn(Optional.of(flour));

        when(ingredientRepository.findById(2L))
                .thenReturn(Optional.of(milk));

        request.setIngredients(List.of(
                createIngredientRequest(1L, "500"),
                createIngredientRequest(2L, "250.5")
        ));

        Recipe recipe = saveRecipeAndCapture();

        assertEquals(2, recipe.getIngredients().size());

        RecipeIngredient first =
                recipe.getIngredients().get(0);

        RecipeIngredient second =
                recipe.getIngredients().get(1);

        assertSame(flour, first.getIngredient());

        assertEquals(
                new BigDecimal("500"),
                first.getQuantity());

        assertSame(milk, second.getIngredient());

        assertEquals(
                new BigDecimal("250.5"),
                second.getQuantity());

        assertSame(recipe, first.getRecipe());
        assertSame(recipe, second.getRecipe());
    }

    @Test
    public void createRecipeWithOptionalQuantity() {

        mockValidRecipeData();

        Ingredient salt =
                createIngredient(3L, "Salt", "g");

        when(ingredientRepository.findById(3L))
                .thenReturn(Optional.of(salt));

        request.setIngredients(List.of(
                createIngredientRequest(3L, null)
        ));

        Recipe recipe = saveRecipeAndCapture();

        assertEquals(1, recipe.getIngredients().size());

        RecipeIngredient ingredient =
                recipe.getIngredients().get(0);

        assertSame(salt, ingredient.getIngredient());
        assertNull(ingredient.getQuantity());
    }

    @Test
    public void createRecipeWithUnknownIngredient() {

        mockValidRecipeData();

        when(ingredientRepository.findById(999L))
                .thenReturn(Optional.empty());

        request.setIngredients(List.of(
                createIngredientRequest(999L, "100")
        ));

        assertInvalidIngredientRequest(
                "Izabrana namirnica ne postoji.");
    }

    @Test
    public void createRecipeWithDuplicateIngredient() {

        mockValidRecipeData();

        Ingredient flour =
                createIngredient(1L, "Flour", "g");

        when(ingredientRepository.findById(1L))
                .thenReturn(Optional.of(flour));

        request.setIngredients(List.of(
                createIngredientRequest(1L, "100"),
                createIngredientRequest(1L, "200")
        ));

        assertInvalidIngredientRequest(
                "Ista namirnica ne može biti dodata više puta.");
    }

    @Test
    public void createRecipeWithNegativeQuantity() {

        mockValidRecipeData();

        Ingredient flour =
                createIngredient(1L, "Flour", "g");

        when(ingredientRepository.findById(1L))
                .thenReturn(Optional.of(flour));

        request.setIngredients(List.of(
                createIngredientRequest(1L, "-100")
        ));

        assertInvalidIngredientRequest(
                "Količina mora biti veća od nule.");
    }

    @Test
    public void createRecipeWithZeroQuantity() {

        mockValidRecipeData();

        Ingredient flour =
                createIngredient(1L, "Flour", "g");

        when(ingredientRepository.findById(1L))
                .thenReturn(Optional.of(flour));

        request.setIngredients(List.of(
                createIngredientRequest(1L, "0")
        ));

        assertInvalidIngredientRequest(
                "Količina mora biti veća od nule.");
    }

    @Test
    public void createRecipeWithExcessiveDecimalPrecision() {

        mockValidRecipeData();

        Ingredient flour =
                createIngredient(1L, "Flour", "g");

        when(ingredientRepository.findById(1L))
                .thenReturn(Optional.of(flour));

        request.setIngredients(List.of(
                createIngredientRequest(1L, "1.1234")
        ));

        assertInvalidIngredientRequest(
                "Količina može imati najviše 9 celih i 3 decimalne cifre.");
    }

    @Test
    public void createRecipeWithExcessiveIntegerDigits() {

        mockValidRecipeData();

        Ingredient flour =
                createIngredient(1L, "Flour", "g");

        when(ingredientRepository.findById(1L))
                .thenReturn(Optional.of(flour));

        request.setIngredients(List.of(
                createIngredientRequest(1L, "1000000000")
        ));

        assertInvalidIngredientRequest(
                "Količina može imati najviše 9 celih i 3 decimalne cifre.");
    }

    @Test
    public void createRecipeWithInvalidIngredientId() {

        mockValidRecipeData();

        request.setIngredients(List.of(
                createIngredientRequest(0L, "100")
        ));

        assertInvalidIngredientRequest(
                "Izabrana namirnica nije ispravna.");

        verifyNoInteractions(ingredientRepository);
    }

    @Test
    public void getRecipeDetailsWithIngredients() {

        Recipe recipe = createTestRecipe();

        Ingredient flour =
                createIngredient(1L, "Flour", "g");

        Ingredient salt =
                createIngredient(2L, "Salt", "g");

        addIngredient(recipe, flour, "500");
        addIngredient(recipe, salt, null);

        when(recipeRepository.findByIdAndRemovedFalse(10L))
                .thenReturn(Optional.of(recipe));

        RecipeDetailsResponse response =
                recipeService.getRecipeById(10L);

        assertEquals(2, response.ingredients().size());

        RecipeIngredientResponse first =
                response.ingredients().get(0);

        assertEquals(1L, first.ingredientId());
        assertEquals("Flour", first.name());
        assertEquals(new BigDecimal("500"), first.quantity());
        assertEquals("g", first.unit());

        assertNull(
                response.ingredients().get(1).quantity());
    }

    @Test
    public void getRecipeDetailsWithBrandedIngredient() {

        Recipe recipe = createTestRecipe();

        Ingredient brandedIngredient =
                createIngredient(1L, "Nutella", "g");

        brandedIngredient.setType(IngredientType.BRANDED);
        brandedIngredient.setTextColor("#8b4513");

        addIngredient(recipe, brandedIngredient, "200");

        when(recipeRepository.findByIdAndRemovedFalse(10L))
                .thenReturn(Optional.of(recipe));

        RecipeDetailsResponse response =
                recipeService.getRecipeById(10L);

        RecipeIngredientResponse ingredient =
                response.ingredients().get(0);

        assertEquals(
                IngredientType.BRANDED,
                ingredient.type());

        assertEquals("#8b4513", ingredient.textColor());
    }

    @Test
    public void getRecipeAllergensWithoutDuplicates() {

        Recipe recipe = createTestRecipe();

        Allergen gluten = createAllergen(1L, "Gluten");
        Allergen milk = createAllergen(2L, "Milk");
        Allergen soy = createAllergen(3L, "Soy");

        Ingredient flour =
                createIngredient(1L, "Flour", "g");

        Ingredient milkIngredient =
                createIngredient(2L, "Milk", "ml");

        Ingredient chocolate =
                createIngredient(3L, "Chocolate", "g");

        flour.setAllergens(Set.of(gluten));
        milkIngredient.setAllergens(Set.of(milk));
        chocolate.setAllergens(Set.of(milk, soy));

        addIngredient(recipe, flour, "500");
        addIngredient(recipe, milkIngredient, "300");
        addIngredient(recipe, chocolate, "100");

        when(recipeRepository.findByIdAndRemovedFalse(10L))
                .thenReturn(Optional.of(recipe));

        RecipeDetailsResponse response =
                recipeService.getRecipeById(10L);

        assertEquals(3, response.allergens().size());

        assertEquals(
                "Gluten",
                response.allergens().get(0).name());

        assertEquals(
                "Milk",
                response.allergens().get(1).name());

        assertEquals(
                "Soy",
                response.allergens().get(2).name());
    }

    @Test
    public void getRecipeWithoutAllergens() {

        Recipe recipe = createTestRecipe();

        Ingredient salt =
                createIngredient(1L, "Salt", "g");

        addIngredient(recipe, salt, null);

        when(recipeRepository.findByIdAndRemovedFalse(10L))
                .thenReturn(Optional.of(recipe));

        RecipeDetailsResponse response =
                recipeService.getRecipeById(10L);

        assertEquals(1, response.ingredients().size());
        assertTrue(response.allergens().isEmpty());
    }

    @Test
    public void getExistingRecipeWithoutIngredients() {

        Recipe recipe = createTestRecipe();

        when(recipeRepository.findByIdAndRemovedFalse(10L))
                .thenReturn(Optional.of(recipe));

        RecipeDetailsResponse response =
                recipeService.getRecipeById(10L);

        assertTrue(response.ingredients().isEmpty());
        assertTrue(response.allergens().isEmpty());
    }
}
