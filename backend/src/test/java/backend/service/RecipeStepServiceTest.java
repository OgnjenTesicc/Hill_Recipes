package backend.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;

import backend.dto.CreateRecipeRequest;
import backend.dto.RecipeDetailsResponse;
import backend.dto.RecipeStepRequest;
import backend.entity.PreparationType;
import backend.entity.Recipe;
import backend.entity.RecipeStep;
import backend.entity.RecipeType;
import backend.entity.RecipeTypeKind;
import backend.entity.User;
import backend.repository.IngredientRepository;
import backend.repository.RecipeRepository;
import backend.repository.RecipeTypeRepository;
import backend.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
public class RecipeStepServiceTest {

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
        request.setName("Pizza");
        request.setMealTypeId(1L);
        request.setDishTypeId(2L);
        request.setDietTypeId(3L);
        request.setServings(4);
        request.setPreparationTime(30);

        image = new MockMultipartFile(
                "image",
                "main.png",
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

    private RecipeStepRequest createStepRequest(
            String title,
            PreparationType type,
            Integer duration) {

        RecipeStepRequest step = new RecipeStepRequest();

        step.setTitle(title);
        step.setDescription("Preparation description");
        step.setPreparationType(type);
        step.setDuration(duration);

        return step;
    }

    private RecipeStep createStep(
            String title,
            PreparationType type,
            Integer duration) {

        RecipeStep step = new RecipeStep();

        step.setTitle(title);
        step.setDescription("Preparation description");
        step.setPreparationType(type);
        step.setDuration(duration);

        return step;
    }

    private Recipe createTestRecipe() {

        Recipe recipe = new Recipe();

        recipe.setId(10L);
        recipe.setName("Pizza");
        recipe.setAuthor(author);
        recipe.setMealType(
                createType(1L, RecipeTypeKind.MEAL));
        recipe.setDishType(
                createType(2L, RecipeTypeKind.DISH));
        recipe.setDietType(
                createType(3L, RecipeTypeKind.DIET));

        recipe.setServings(4);
        recipe.setPreparationTime(30);
        recipe.setMainImagePath("main.png");
        recipe.setCreatedAt(LocalDateTime.now());

        return recipe;
    }

    private Recipe saveRecipeAndCapture() {

        when(recipeImageService.saveImage(image))
                .thenReturn("main.png");

        when(recipeRepository.save(any(Recipe.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        TransactionSynchronizationManager.initSynchronization();

        try {

            recipeService.createRecipe(
                    "testuser", request, image);

            ArgumentCaptor<Recipe> captor =
                    ArgumentCaptor.forClass(Recipe.class);

            verify(recipeRepository).save(captor.capture());

            return captor.getValue();

        } finally {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test
    public void createRecipeWithOrderedSteps() {

        mockValidRecipeData();

        request.setSteps(List.of(
                createStepRequest(
                        "Prepare dough", PreparationType.NO_HEAT, null),
                createStepRequest(
                        "Bake pizza", PreparationType.BAKING, 25),
                createStepRequest(
                        "Serve pizza", PreparationType.OTHER, null)
        ));

        Recipe recipe = saveRecipeAndCapture();

        assertEquals(3, recipe.getSteps().size());

        assertEquals("Prepare dough",
                recipe.getSteps().get(0).getTitle());

        assertEquals(1,
                recipe.getSteps().get(0).getStepOrder());

        assertEquals(2,
                recipe.getSteps().get(1).getStepOrder());

        assertEquals(3,
                recipe.getSteps().get(2).getStepOrder());

        assertEquals(25,
                recipe.getSteps().get(1).getDuration());

        assertSame(recipe,
                recipe.getSteps().get(0).getRecipe());
    }

    @ParameterizedTest
    @EnumSource(
            value = PreparationType.class,
            names = {"NO_HEAT", "OTHER"},
            mode = EnumSource.Mode.EXCLUDE)
    public void rejectMissingRequiredDuration(
            PreparationType type) {

        mockValidRecipeData();

        request.setSteps(List.of(
                createStepRequest("Prepare pizza", type, null)
        ));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeService.createRecipe(
                        "testuser", request, image));

        assertEquals(HttpStatus.BAD_REQUEST,
                exception.getStatusCode());

        assertEquals(
                "Trajanje je obavezno za izabrani tip pripreme.",
                exception.getReason());

        verify(recipeRepository, never()).save(any());
        verifyNoInteractions(recipeImageService);
    }

    @ParameterizedTest
    @EnumSource(
            value = PreparationType.class,
            names = {"NO_HEAT", "OTHER"})
    public void allowOptionalDuration(
            PreparationType type) {

        mockValidRecipeData();

        request.setSteps(List.of(
                createStepRequest("Prepare pizza", type, null)
        ));

        Recipe recipe = saveRecipeAndCapture();

        assertEquals(1, recipe.getSteps().size());
        assertNull(recipe.getSteps().get(0).getDuration());
    }

    @Test
    public void rejectZeroDuration() {

        mockValidRecipeData();

        request.setSteps(List.of(
                createStepRequest(
                        "Bake pizza", PreparationType.BAKING, 0)
        ));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeService.createRecipe(
                        "testuser", request, image));

        assertEquals(HttpStatus.BAD_REQUEST,
                exception.getStatusCode());

        verify(recipeRepository, never()).save(any());
        verifyNoInteractions(recipeImageService);
    }

    @Test
    public void createStepWithMultipleImages() {

        mockValidRecipeData();

        MockMultipartFile firstImage = new MockMultipartFile(
                "stepImages", "first.png",
                "image/png", new byte[] {4, 5, 6});

        MockMultipartFile secondImage = new MockMultipartFile(
                "stepImages", "second.png",
                "image/png", new byte[] {7, 8, 9});

        RecipeStepRequest step = createStepRequest(
                "Bake pizza", PreparationType.BAKING, 25);

        step.setImages(List.of(firstImage, secondImage));

        request.setSteps(List.of(step));

        when(recipeImageService.saveImage(firstImage))
                .thenReturn("first.png");

        when(recipeImageService.saveImage(secondImage))
                .thenReturn("second.png");

        Recipe recipe = saveRecipeAndCapture();

        assertEquals(
                List.of("first.png", "second.png"),
                recipe.getSteps().get(0).getImages());

        verify(recipeImageService).saveImage(firstImage);
        verify(recipeImageService).saveImage(secondImage);
    }

    @Test
    public void returnRecipeStepsInCorrectOrder() {

        Recipe recipe = createTestRecipe();

        RecipeStep first = createStep(
                "Prepare dough", PreparationType.NO_HEAT, null);

        RecipeStep second = createStep(
                "Bake pizza", PreparationType.BAKING, 25);

        second.addImage("first.png");
        second.addImage("second.png");

        recipe.addStep(first);
        recipe.addStep(second);

        // Simulate steps received in a different order.
        java.util.Collections.swap(recipe.getSteps(), 0, 1);

        when(recipeRepository.findByIdAndRemovedFalse(10L))
                .thenReturn(Optional.of(recipe));

        RecipeDetailsResponse response =
                recipeService.getRecipeById(10L);

        assertEquals(2, response.steps().size());

        assertEquals("Prepare dough",
                response.steps().get(0).title());

        assertEquals("Bake pizza",
                response.steps().get(1).title());

        assertEquals(
                List.of(
                        "/api/recipes/10/steps/2/images/0",
                        "/api/recipes/10/steps/2/images/1"),
                response.steps().get(1).imageUrls());
    }

    @Test
    public void loadStepImageSuccessfully() {

        Recipe recipe = createTestRecipe();

        RecipeStep step = createStep(
                "Bake pizza", PreparationType.BAKING, 25);

        step.addImage("step.png");

        recipe.addStep(step);

        Resource resource = mock(Resource.class);

        when(recipeRepository.findByIdAndRemovedFalse(10L))
                .thenReturn(Optional.of(recipe));

        when(recipeImageService.loadImage("step.png"))
                .thenReturn(resource);

        assertSame(
                resource,
                recipeService.getStepImage(10L, 1, 0));
    }

    @Test
    public void rejectInvalidStepImageIndex() {

        Recipe recipe = createTestRecipe();

        RecipeStep step = createStep(
                "Bake pizza", PreparationType.BAKING, 25);

        step.addImage("step.png");
        recipe.addStep(step);

        when(recipeRepository.findByIdAndRemovedFalse(10L))
                .thenReturn(Optional.of(recipe));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeService.getStepImage(10L, 1, 5));

        assertEquals(HttpStatus.NOT_FOUND,
                exception.getStatusCode());

        verifyNoInteractions(recipeImageService);
    }

    @Test
    public void rejectStepImageForRemovedRecipe() {

        when(recipeRepository.findByIdAndRemovedFalse(10L))
                .thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeService.getStepImage(10L, 1, 0));

        assertEquals(HttpStatus.NOT_FOUND,
                exception.getStatusCode());

        verifyNoInteractions(recipeImageService);
    }

    @Test
    public void deleteStepImagesOnRollback() {

        mockValidRecipeData();

        MockMultipartFile stepImage = new MockMultipartFile(
                "stepImages", "step.png",
                "image/png", new byte[] {4, 5, 6});

        RecipeStepRequest step = createStepRequest(
                "Bake pizza", PreparationType.BAKING, 25);

        step.setImages(List.of(stepImage));
        request.setSteps(List.of(step));

        when(recipeImageService.saveImage(image))
                .thenReturn("main.png");

        when(recipeImageService.saveImage(stepImage))
                .thenReturn("step.png");

        when(recipeRepository.save(any(Recipe.class)))
                .thenThrow(new IllegalStateException("Save failed"));

        TransactionSynchronizationManager.initSynchronization();

        try {

            assertThrows(
                    IllegalStateException.class,
                    () -> recipeService.createRecipe(
                            "testuser", request, image));

            for (TransactionSynchronization synchronization :
                    TransactionSynchronizationManager
                            .getSynchronizations()) {

                synchronization.afterCompletion(
                        TransactionSynchronization.STATUS_ROLLED_BACK);
            }

            verify(recipeImageService).deleteImage("main.png");
            verify(recipeImageService).deleteImage("step.png");

        } finally {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }
}