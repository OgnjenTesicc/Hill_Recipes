package backend.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;

import backend.dto.RecipeIngredientRequest;
import backend.dto.RecipeResponse;
import backend.dto.RecipeStepRequest;
import backend.dto.UpdateRecipeRequest;
import backend.entity.Allergen;
import backend.entity.Ingredient;
import backend.entity.PreparationType;
import backend.entity.Recipe;
import backend.entity.RecipeIngredient;
import backend.entity.RecipeStep;
import backend.entity.RecipeType;
import backend.entity.RecipeTypeKind;
import backend.entity.User;
import backend.repository.IngredientRepository;
import backend.repository.RecipeRepository;
import backend.repository.RecipeTypeRepository;
import backend.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
public class RecipeUpdateServiceTest {

    @Mock
    private RecipeRepository recipeRepository;

    @Mock
    private RecipeTypeRepository recipeTypeRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private RecipeImageService recipeImageService;

    @Mock
    private RecipeVideoService recipeVideoService;

    @Mock
    private IngredientRepository ingredientRepository;

    @InjectMocks
    private RecipeService recipeService;

    private Recipe recipe;
    private User author;
    private UpdateRecipeRequest request;
    private LocalDateTime createdAt;

    @BeforeEach
    public void setUp() {

        author = new User();
        author.setId(1L);
        author.setUsername("testuser");
        author.setActive(true);

        createdAt = LocalDateTime.of(
                2026, 12, 21, 10, 0);

        recipe = new Recipe();
        recipe.setId(10L);
        recipe.setName("Pizza");
        recipe.setAuthor(author);
        recipe.setAuthorRegion("Vojvodina");
        recipe.setCreatedAt(createdAt);
        recipe.setServings(4);
        recipe.setPreparationTime(30);
        recipe.setMainImagePath("main.png");

        recipe.setMealType(
                createType(1L, RecipeTypeKind.MEAL));

        recipe.setDishType(
                createType(2L, RecipeTypeKind.DISH));

        recipe.setDietType(
                createType(3L, RecipeTypeKind.DIET));

        request = new UpdateRecipeRequest();
        request.setName("Updated pizza");
        request.setMealTypeId(1L);
        request.setDishTypeId(2L);
        request.setDietTypeId(3L);
        request.setServings(6);
        request.setPreparationTime(40);

        TransactionSynchronizationManager
                .initSynchronization();
    }

    @AfterEach
    public void tearDown() {

        TransactionSynchronizationManager
                .clearSynchronization();
    }

    private RecipeType createType(
            Long id, RecipeTypeKind kind) {

        RecipeType type = new RecipeType();
        type.setId(id);
        type.setKind(kind);
        type.setName(kind.name());

        return type;
    }

    private void mockValidRecipeData() {

        when(recipeRepository.findByIdAndRemovedFalse(10L))
                .thenReturn(Optional.of(recipe));

        when(recipeTypeRepository.findById(1L))
                .thenReturn(Optional.of(recipe.getMealType()));

        when(recipeTypeRepository.findById(2L))
                .thenReturn(Optional.of(recipe.getDishType()));

        when(recipeTypeRepository.findById(3L))
                .thenReturn(Optional.of(recipe.getDietType()));
    }

    private void mockSuccessfulSave() {

        when(recipeRepository.save(any(Recipe.class)))
                .thenAnswer(invocation ->
                        invocation.getArgument(0));
    }

    private RecipeResponse updateRecipe() {

        return recipeService.updateRecipe(
                10L,
                "testuser",
                request,
                null,
                List.of(),
                null);
    }

    private void commitTransaction() {

        for (TransactionSynchronization synchronization :
                TransactionSynchronizationManager
                        .getSynchronizations()) {

            synchronization.afterCommit();
        }
    }

    private void rollbackTransaction() {

        for (TransactionSynchronization synchronization :
                TransactionSynchronizationManager
                        .getSynchronizations()) {

            synchronization.afterCompletion(
                    TransactionSynchronization.STATUS_ROLLED_BACK);
        }
    }

    @Test
    public void updateRecipeSuccessfully() {

        mockValidRecipeData();
        mockSuccessfulSave();

        RecipeResponse response = updateRecipe();

        assertEquals(10L, response.id());
        assertEquals("Updated pizza", response.name());
        assertEquals(6, response.servings());
        assertEquals(40, response.preparationTime());

        assertSame(author, recipe.getAuthor());
        assertEquals(createdAt, recipe.getCreatedAt());
        assertEquals("Vojvodina", recipe.getAuthorRegion());
        assertEquals("main.png", recipe.getMainImagePath());

        verify(recipeRepository).save(recipe);
        verifyNoInteractions(recipeImageService);
    }

    @Test
    public void rejectUpdateByDifferentAuthor() {

        when(recipeRepository.findByIdAndRemovedFalse(10L))
                .thenReturn(Optional.of(recipe));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeService.updateRecipe(
                        10L,
                        "differentUser",
                        request,
                        null,
                        List.of(),
                        null));

        assertEquals(
                HttpStatus.FORBIDDEN,
                exception.getStatusCode());

        verify(recipeRepository, never()).save(any());
        verifyNoInteractions(recipeImageService);
    }

    @Test
    public void rejectUpdateOfMissingOrRemovedRecipe() {

        when(recipeRepository.findByIdAndRemovedFalse(10L))
                .thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                this::updateRecipe);

        assertEquals(
                HttpStatus.NOT_FOUND,
                exception.getStatusCode());

        verify(recipeRepository, never()).save(any());
    }

    @Test
    public void updateExistingStepAndRetainImage() {

        RecipeStep step = new RecipeStep();
        step.setId(20L);
        step.setTitle("Preparation");
        step.setDescription("Prepare ingredients");
        step.setPreparationType(PreparationType.NO_HEAT);
        step.addImage("first.png");
        step.addImage("second.png");

        recipe.addStep(step);

        RecipeStepRequest updatedStep =
                new RecipeStepRequest();

        updatedStep.setId(20L);
        updatedStep.setTitle("Updated preparation");
        updatedStep.setDescription("Mix ingredients");
        updatedStep.setPreparationType(
                PreparationType.NO_HEAT);

        updatedStep.setRetainedImageIndexes(List.of(0));

        request.setSteps(List.of(updatedStep));

        mockValidRecipeData();
        mockSuccessfulSave();

        updateRecipe();

        assertEquals(1, recipe.getSteps().size());
        assertSame(step, recipe.getSteps().get(0));
        assertEquals(20L, step.getId());
        assertEquals("Updated preparation", step.getTitle());
        assertEquals(List.of("first.png"), step.getImages());

        verifyNoInteractions(recipeImageService);

        commitTransaction();

        verify(recipeImageService).deleteImage("second.png");

        verify(recipeImageService, never())
                .deleteImage("first.png");
    }

    @Test
    public void rejectStepFromDifferentRecipe() {

        RecipeStepRequest step = new RecipeStepRequest();

        step.setId(999L);
        step.setTitle("Preparation");
        step.setDescription("Prepare ingredients");
        step.setPreparationType(PreparationType.NO_HEAT);

        request.setSteps(List.of(step));

        mockValidRecipeData();

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                this::updateRecipe);

        assertEquals(
                HttpStatus.BAD_REQUEST,
                exception.getStatusCode());

        verify(recipeRepository, never()).save(any());
    }

    @Test
    public void replaceMainImageAfterCommit() {

        MockMultipartFile newImage = new MockMultipartFile(
                "image",
                "new.png",
                "image/png",
                new byte[] {1, 2, 3});

        mockValidRecipeData();
        mockSuccessfulSave();

        when(recipeImageService.saveImage(newImage))
                .thenReturn("new.png");

        recipeService.updateRecipe(
                10L,
                "testuser",
                request,
                newImage,
                List.of(),
                null);

        assertEquals("new.png", recipe.getMainImagePath());

        verify(recipeImageService, never())
                .deleteImage("main.png");

        commitTransaction();

        verify(recipeImageService).deleteImage("main.png");

        verify(recipeImageService, never())
                .deleteImage("new.png");
    }

    @Test
    public void deleteNewImageOnRollback() {

        MockMultipartFile newImage = new MockMultipartFile(
                "image",
                "new.png",
                "image/png",
                new byte[] {1, 2, 3});

        mockValidRecipeData();

        when(recipeImageService.saveImage(newImage))
                .thenReturn("new.png");

        when(recipeRepository.save(any(Recipe.class)))
                .thenThrow(new IllegalStateException(
                        "Database error"));

        assertThrows(
                IllegalStateException.class,
                () -> recipeService.updateRecipe(
                        10L,
                        "testuser",
                        request,
                        newImage,
                        List.of(),
                        null));

        rollbackTransaction();

        verify(recipeImageService).deleteImage("new.png");

        verify(recipeImageService, never())
                .deleteImage("main.png");
    }

    @Test
    public void updateIngredientsAndRecalculateAllergens() {

        Allergen allergen = new Allergen();
        allergen.setId(1L);
        allergen.setName("Gluten");

        Ingredient flour = new Ingredient();
        flour.setId(100L);
        flour.setName("Flour");
        flour.getAllergens().add(allergen);

        RecipeIngredient oldIngredient =
                new RecipeIngredient();

        oldIngredient.setIngredient(flour);
        oldIngredient.setQuantity(new BigDecimal("200"));

        recipe.addIngredient(oldIngredient);

        Ingredient rice = new Ingredient();
        rice.setId(101L);
        rice.setName("Rice");

        RecipeIngredientRequest ingredientRequest =
                new RecipeIngredientRequest();

        ingredientRequest.setIngredientId(101L);
        ingredientRequest.setQuantity(new BigDecimal("300"));

        request.setIngredients(List.of(ingredientRequest));

        mockValidRecipeData();
        mockSuccessfulSave();

        when(ingredientRepository.findById(101L))
                .thenReturn(Optional.of(rice));

        updateRecipe();

        assertEquals(1, recipe.getIngredients().size());

        assertEquals(101L,
                recipe.getIngredients().get(0)
                        .getIngredient().getId());

        assertEquals(
                new BigDecimal("300"),
                recipe.getIngredients().get(0).getQuantity());

        assertTrue(
                recipeService.getRecipeById(10L)
                        .allergens().isEmpty());
    }
}