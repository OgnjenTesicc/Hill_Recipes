
package backend.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;

import backend.dto.CreateRecipeRequest;
import backend.dto.RecipeResponse;
import backend.dto.RecipePageResponse;
import backend.dto.RecipeDetailsResponse;
import backend.entity.Recipe;
import backend.entity.RecipeType;
import backend.entity.RecipeTypeKind;
import backend.entity.Role;
import backend.entity.User;
import backend.repository.RecipeRepository;
import backend.repository.RecipeTypeRepository;
import backend.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
public class RecipeServiceTest {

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
        request.setName("Palacinke");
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

    private RecipeType createType(Long id, RecipeTypeKind kind) {

        RecipeType type = new RecipeType();
        type.setId(id);
        type.setKind(kind);

        return type;
    }

    private void mockValidRecipeTypes() {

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

    private Recipe createTestRecipe(Long id, String name) {

        Recipe recipe = new Recipe();

        recipe.setId(id);
        recipe.setName(name);
        recipe.setAuthor(author);
        recipe.setMealType(createType(1L, RecipeTypeKind.MEAL));
        recipe.setDishType(createType(2L, RecipeTypeKind.DISH));
        recipe.setDietType(createType(3L, RecipeTypeKind.DIET));
        recipe.setServings(4);
        recipe.setPreparationTime(30);
        recipe.setMainImagePath("recipe.png");
        recipe.setAuthorRegion("Vojvodina");
        recipe.setCreatedAt(LocalDateTime.now());

        return recipe;
    }

    private User createAdmin() {

        Role role = new Role();
        role.setName("ADMIN");

        User admin = new User();
        admin.setId(2L);
        admin.setUsername("admin");
        admin.setActive(true);
        admin.setRole(role);

        return admin;
    }

    @Test
    public void createRecipeSuccessfully() {

        when(userRepository.findByUsername("testuser"))
                .thenReturn(Optional.of(author));

        mockValidRecipeTypes();

        when(recipeImageService.saveImage(image))
                .thenReturn("recipe.png");

        when(recipeRepository.save(any(Recipe.class)))
                .thenAnswer(invocation -> {

                    Recipe recipe = invocation.getArgument(0);
                    recipe.setId(10L);

                    return recipe;
                });

        TransactionSynchronizationManager.initSynchronization();

        try {

            RecipeResponse response = recipeService.createRecipe(
                    "testuser", request, image);

            assertEquals(10L, response.id());
            assertEquals("Palacinke", response.name());
            assertEquals("testuser", response.authorUsername());
            assertEquals("Vojvodina", response.authorRegion());
            assertEquals(4, response.servings());
            assertEquals(30, response.preparationTime());
            assertEquals(1L, response.mealTypeId());
            assertEquals(2L, response.dishTypeId());
            assertEquals(3L, response.dietTypeId());
            assertEquals("/api/recipes/10/image",
                    response.mainImageUrl());

            assertNotNull(response.createdAt());

            verify(recipeRepository).save(any(Recipe.class));
            verify(recipeImageService).saveImage(image);

        } finally {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test
    public void createRecipeWithUnknownAuthor() {

        when(userRepository.findByUsername("unknown"))
                .thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeService.createRecipe(
                        "unknown", request, image));

        assertEquals(HttpStatus.NOT_FOUND,
                exception.getStatusCode());

        verify(recipeRepository, never()).save(any());
        verifyNoInteractions(recipeImageService);
    }

    @Test
    public void createRecipeWithInactiveAuthor() {

        author.setActive(false);

        when(userRepository.findByUsername("testuser"))
                .thenReturn(Optional.of(author));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeService.createRecipe(
                        "testuser", request, image));

        assertEquals(HttpStatus.NOT_FOUND,
                exception.getStatusCode());

        verify(recipeRepository, never()).save(any());
        verifyNoInteractions(recipeImageService);
    }

    @Test
    public void createRecipeWithUnknownType() {

        when(userRepository.findByUsername("testuser"))
                .thenReturn(Optional.of(author));

        when(recipeTypeRepository.findById(1L))
                .thenReturn(Optional.empty());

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
    public void createRecipeWithWrongTypeKind() {

        when(userRepository.findByUsername("testuser"))
                .thenReturn(Optional.of(author));

        when(recipeTypeRepository.findById(1L))
                .thenReturn(Optional.of(
                        createType(1L, RecipeTypeKind.DIET)));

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
    public void recipeKeepsOriginalAuthorRegion() {

        when(userRepository.findByUsername("testuser"))
                .thenReturn(Optional.of(author));

        mockValidRecipeTypes();

        when(recipeImageService.saveImage(image))
                .thenReturn("recipe.png");

        when(recipeRepository.save(any(Recipe.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        TransactionSynchronizationManager.initSynchronization();

        try {

            recipeService.createRecipe("testuser", request, image);

            ArgumentCaptor<Recipe> captor =
                    ArgumentCaptor.forClass(Recipe.class);

            verify(recipeRepository).save(captor.capture());

            Recipe savedRecipe = captor.getValue();

            author.setRegion("Sumadija");

            assertEquals("Vojvodina",
                    savedRecipe.getAuthorRegion());

        } finally {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test
    public void deleteImageOnRollback() {

        when(userRepository.findByUsername("testuser"))
                .thenReturn(Optional.of(author));

        mockValidRecipeTypes();

        when(recipeImageService.saveImage(image))
                .thenReturn("recipe.png");

        when(recipeRepository.save(any(Recipe.class)))
                .thenThrow(new IllegalStateException("Database error"));

        TransactionSynchronizationManager.initSynchronization();

        try {

            assertThrows(
                    IllegalStateException.class,
                    () -> recipeService.createRecipe(
                            "testuser", request, image));

            for (TransactionSynchronization synchronization :
                    TransactionSynchronizationManager.getSynchronizations()) {

                synchronization.afterCompletion(
                        TransactionSynchronization.STATUS_ROLLED_BACK);
            }

            verify(recipeImageService).deleteImage("recipe.png");

        } finally {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test
    public void getRecipesByAuthorSuccessfully() {

        Recipe recipe = createTestRecipe(10L, "Palacinke");

        when(userRepository.findByUsername("testuser"))
                .thenReturn(Optional.of(author));

        when(recipeRepository.findByAuthorIdAndRemovedFalse(
                eq(1L), any(Pageable.class)))
                .thenAnswer(invocation -> {

                    Pageable pageable = invocation.getArgument(1);

                    return new PageImpl<>(
                            List.of(recipe), pageable, 1);
                });

        RecipePageResponse response =
                recipeService.getRecipesByAuthor("testuser", 0, 6);

        assertEquals(1, response.content().size());
        assertEquals(1L, response.totalElements());
        assertEquals(1, response.totalPages());
        assertTrue(response.last());

        RecipeResponse result = response.content().get(0);

        assertEquals(10L, result.id());
        assertEquals("Palacinke", result.name());
        assertEquals("testuser", result.authorUsername());
        assertEquals("/api/recipes/10/image", result.mainImageUrl());
    }

    @Test
    public void getRecipesWithPaginationAndSorting() {

        Recipe first = createTestRecipe(10L, "Palacinke");
        Recipe second = createTestRecipe(9L, "Pica");

        when(userRepository.findByUsername("testuser"))
                .thenReturn(Optional.of(author));

        when(recipeRepository.findByAuthorIdAndRemovedFalse(
                eq(1L), any(Pageable.class)))
                .thenAnswer(invocation -> {

                    Pageable pageable = invocation.getArgument(1);

                    return new PageImpl<>(
                            List.of(first, second), pageable, 7);
                });

        RecipePageResponse response =
                recipeService.getRecipesByAuthor("testuser", 1, 2);

        assertEquals(1, response.page());
        assertEquals(2, response.size());
        assertEquals(7L, response.totalElements());
        assertEquals(4, response.totalPages());
        assertFalse(response.last());

        ArgumentCaptor<Pageable> captor =
                ArgumentCaptor.forClass(Pageable.class);

        verify(recipeRepository)
                .findByAuthorIdAndRemovedFalse(eq(1L), captor.capture());

        Pageable pageable = captor.getValue();

        assertEquals(1, pageable.getPageNumber());
        assertEquals(2, pageable.getPageSize());

        assertEquals(
                Sort.Direction.DESC,
                pageable.getSort()
                        .getOrderFor("createdAt")
                        .getDirection());

        assertEquals(
                Sort.Direction.DESC,
                pageable.getSort()
                        .getOrderFor("id")
                        .getDirection());
    }

    @Test
    public void getRecipesForAuthorWithoutRecipes() {

        when(userRepository.findByUsername("testuser"))
                .thenReturn(Optional.of(author));

        when(recipeRepository.findByAuthorIdAndRemovedFalse(
                eq(1L), any(Pageable.class)))
                .thenAnswer(invocation ->
                        Page.empty(invocation.getArgument(1)));

        RecipePageResponse response =
                recipeService.getRecipesByAuthor("testuser", 0, 6);

        assertTrue(response.content().isEmpty());
        assertEquals(0L, response.totalElements());
        assertEquals(0, response.totalPages());
        assertTrue(response.last());
    }

    @Test
    public void getRecipesForUnknownAuthor() {

        when(userRepository.findByUsername("unknown"))
                .thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeService.getRecipesByAuthor(
                        "unknown", 0, 6));

        assertEquals(HttpStatus.NOT_FOUND,
                exception.getStatusCode());

        verifyNoInteractions(recipeRepository);
    }

    @Test
    public void getRecipesForInactiveAuthor() {

        author.setActive(false);

        when(userRepository.findByUsername("testuser"))
                .thenReturn(Optional.of(author));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeService.getRecipesByAuthor(
                        "testuser", 0, 6));

        assertEquals(HttpStatus.NOT_FOUND,
                exception.getStatusCode());

        verifyNoInteractions(recipeRepository);
    }

    @Test
    public void getRecipesWithNegativePage() {

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeService.getRecipesByAuthor(
                        "testuser", -1, 6));

        assertEquals(HttpStatus.BAD_REQUEST,
                exception.getStatusCode());

        verifyNoInteractions(recipeRepository);
    }

    @Test
    public void getRecipesWithZeroPageSize() {

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeService.getRecipesByAuthor(
                        "testuser", 0, 0));

        assertEquals(HttpStatus.BAD_REQUEST,
                exception.getStatusCode());

        verifyNoInteractions(recipeRepository);
    }

    @Test
    public void getRecipesWithExcessivePageSize() {

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeService.getRecipesByAuthor(
                        "testuser", 0, 51));

        assertEquals(HttpStatus.BAD_REQUEST,
                exception.getStatusCode());

        verifyNoInteractions(recipeRepository);
    }

    @Test
    public void getRecipeByIdSuccessfully() {

        Recipe recipe = createTestRecipe(10L, "Palacinke");

        recipe.getMealType().setName("Dorucak");
        recipe.getDishType().setName("Palacinke");
        recipe.getDietType().setName("Vegetarijanska");

        when(recipeRepository.findByIdAndRemovedFalse(10L))
                .thenReturn(Optional.of(recipe));

        RecipeDetailsResponse response =
                recipeService.getRecipeById(10L);

        assertEquals(10L, response.id());
        assertEquals("Palacinke", response.name());
        assertEquals("testuser", response.authorUsername());
        assertEquals("Dorucak", response.mealType());
        assertEquals("Palacinke", response.dishType());
        assertEquals("Vegetarijanska", response.dietType());
        assertEquals(4, response.servings());
        assertEquals(30, response.preparationTime());
        assertEquals("Vojvodina", response.authorRegion());
        assertEquals("/api/recipes/10/image",
                response.mainImageUrl());
        assertEquals(recipe.getCreatedAt(), response.createdAt());

        verify(recipeRepository).findByIdAndRemovedFalse(10L);
    }

    @Test
    public void getRecipeByIdNotFound() {

        when(recipeRepository.findByIdAndRemovedFalse(999L))
                .thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeService.getRecipeById(999L));

        assertEquals(HttpStatus.NOT_FOUND,
                exception.getStatusCode());

        assertEquals("Recept nije pronađen.",
                exception.getReason());

        verify(recipeRepository).findByIdAndRemovedFalse(999L);
    }

    // Soft delete tests

    @Test
    public void removeRecipeByAuthorSuccessfully() {

        Recipe recipe = createTestRecipe(10L, "Palacinke");

        when(recipeRepository.findById(10L))
                .thenReturn(Optional.of(recipe));

        assertFalse(recipe.isRemoved());

        recipeService.removeRecipeByAuthor(10L, "testuser");

        assertTrue(recipe.isRemoved());

        verify(recipeRepository).save(recipe);
        verify(recipeRepository, never()).delete(any(Recipe.class));
        verify(recipeRepository, never()).deleteById(anyLong());
        verifyNoInteractions(recipeImageService);
    }

    @Test
    public void removeRecipeByDifferentAuthor() {

        Recipe recipe = createTestRecipe(10L, "Palacinke");

        when(recipeRepository.findById(10L))
                .thenReturn(Optional.of(recipe));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeService.removeRecipeByAuthor(
                        10L, "anotheruser"));

        assertEquals(HttpStatus.FORBIDDEN,
                exception.getStatusCode());

        assertFalse(recipe.isRemoved());

        verify(recipeRepository, never()).save(any());
    }

    @Test
    public void removeNonExistingRecipe() {

        when(recipeRepository.findById(999L))
                .thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeService.removeRecipeByAuthor(
                        999L, "testuser"));

        assertEquals(HttpStatus.NOT_FOUND,
                exception.getStatusCode());

        verify(recipeRepository, never()).save(any());
    }

    @Test
    public void removeRecipeByAdminSuccessfully() {

        User admin = createAdmin();

        Recipe recipe = createTestRecipe(10L, "Palacinke");

        when(userRepository.findByUsername("admin"))
                .thenReturn(Optional.of(admin));

        when(recipeRepository.findById(10L))
                .thenReturn(Optional.of(recipe));

        recipeService.removeRecipeByAdmin(10L, "admin");

        assertTrue(recipe.isRemoved());

        verify(recipeRepository).save(recipe);
        verify(recipeRepository, never()).delete(any(Recipe.class));
        verify(recipeRepository, never()).deleteById(anyLong());
        verifyNoInteractions(recipeImageService);
    }

    @Test
    public void removeRecipeByNonAdmin() {

        Role role = new Role();
        role.setName("USER");

        author.setRole(role);

        when(userRepository.findByUsername("testuser"))
                .thenReturn(Optional.of(author));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeService.removeRecipeByAdmin(
                        10L, "testuser"));

        assertEquals(HttpStatus.FORBIDDEN,
                exception.getStatusCode());

        verifyNoInteractions(recipeRepository);
    }

    @Test
    public void removeAlreadyRemovedRecipe() {

        User admin = createAdmin();

        Recipe recipe = createTestRecipe(10L, "Palacinke");
        recipe.setRemoved(true);

        when(userRepository.findByUsername("admin"))
                .thenReturn(Optional.of(admin));

        when(recipeRepository.findById(10L))
                .thenReturn(Optional.of(recipe));

        assertDoesNotThrow(
                () -> recipeService.removeRecipeByAdmin(
                        10L, "admin"));

        assertTrue(recipe.isRemoved());

        verify(recipeRepository).save(recipe);
    }

    @Test
    public void getRemovedRecipeAsRegularUser() {

        when(recipeRepository.findByIdAndRemovedFalse(10L))
                .thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeService.getRecipeById(10L));

        assertEquals(HttpStatus.NOT_FOUND,
                exception.getStatusCode());

        assertEquals("Recept nije pronađen.",
                exception.getReason());

        verify(recipeRepository, never()).findById(anyLong());
    }

    @Test
    public void getRemovedRecipeImageAsRegularUser() {

        when(recipeRepository.findByIdAndRemovedFalse(10L))
                .thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeService.getRecipeImage(10L));

        assertEquals(HttpStatus.NOT_FOUND,
                exception.getStatusCode());

        verifyNoInteractions(recipeImageService);
    }

    @Test
    public void getRemovedRecipeAsAdmin() {

        User admin = createAdmin();

        Recipe recipe = createTestRecipe(10L, "Palacinke");
        recipe.setRemoved(true);

        when(userRepository.findByUsername("admin"))
                .thenReturn(Optional.of(admin));

        when(recipeRepository.findById(10L))
                .thenReturn(Optional.of(recipe));

        RecipeDetailsResponse response =
                recipeService.getRecipeByIdForAdmin(
                        10L, "admin");

        assertEquals(10L, response.id());
        assertEquals("Palacinke", response.name());

        assertEquals("/api/admin/recipes/10/image",
                response.mainImageUrl());
    }

    @Test
    public void getRemovedRecipeImageAsAdmin() {

        User admin = createAdmin();

        Recipe recipe = createTestRecipe(10L, "Palacinke");
        recipe.setRemoved(true);

        Resource imageResource = mock(Resource.class);

        when(userRepository.findByUsername("admin"))
                .thenReturn(Optional.of(admin));

        when(recipeRepository.findById(10L))
                .thenReturn(Optional.of(recipe));

        when(recipeImageService.loadImage("recipe.png"))
                .thenReturn(imageResource);

        Resource result = recipeService.getRecipeImageForAdmin(
                10L, "admin");

        assertSame(imageResource, result);

        verify(recipeImageService).loadImage("recipe.png");
    }

    @Test
    public void getRecipeDetailsAsNonAdmin() {

        Role role = new Role();
        role.setName("USER");

        author.setRole(role);

        when(userRepository.findByUsername("testuser"))
                .thenReturn(Optional.of(author));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeService.getRecipeByIdForAdmin(
                        10L, "testuser"));

        assertEquals(HttpStatus.FORBIDDEN,
                exception.getStatusCode());

        verifyNoInteractions(recipeRepository);
    }

    @Test
    public void getRecipeImageAsNonAdmin() {

        Role role = new Role();
        role.setName("USER");

        author.setRole(role);

        when(userRepository.findByUsername("testuser"))
                .thenReturn(Optional.of(author));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeService.getRecipeImageForAdmin(
                        10L, "testuser"));

        assertEquals(HttpStatus.FORBIDDEN,
                exception.getStatusCode());

        verifyNoInteractions(recipeRepository);
        verifyNoInteractions(recipeImageService);
    }
}
