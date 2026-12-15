
package backend.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.time.LocalDateTime;
import java.util.Collections;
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
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import backend.dto.CreateRecipeRequest;
import backend.dto.RecipeDetailsResponse;
import backend.entity.Recipe;
import backend.entity.RecipeType;
import backend.entity.RecipeTypeKind;
import backend.entity.Role;
import backend.entity.User;
import backend.repository.IngredientRepository;
import backend.repository.RecipeRepository;
import backend.repository.RecipeTypeRepository;
import backend.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
public class RecipeMediaServiceTest {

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

    @Mock
    private RecipeVideoService recipeVideoService;

    @InjectMocks
    private RecipeService recipeService;

    private User author;
    private CreateRecipeRequest request;

    private MockMultipartFile image;
    private MockMultipartFile additionalImage;
    private MockMultipartFile video;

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

        additionalImage = new MockMultipartFile(
                "additionalImages",
                "additional.png",
                "image/png",
                new byte[] {4, 5, 6});

        video = new MockMultipartFile(
                "video",
                "recipe.mp4",
                "video/mp4",
                new byte[] {7, 8, 9});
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
        recipe.setAuthorRegion("Vojvodina");
        recipe.setCreatedAt(LocalDateTime.now());

        return recipe;
    }

    private void mockAdmin() {

        Role role = new Role();
        role.setName("ADMIN");

        User admin = new User();

        admin.setId(2L);
        admin.setUsername("admin");
        admin.setActive(true);
        admin.setRole(role);

        when(userRepository.findByUsername("admin"))
                .thenReturn(Optional.of(admin));
    }

    private void mockSuccessfulSave() {

        when(recipeImageService.saveImage(image))
                .thenReturn("main.png");

        when(recipeRepository.save(any(Recipe.class)))
                .thenAnswer(invocation -> {

                    Recipe recipe = invocation.getArgument(0);
                    recipe.setId(10L);

                    return recipe;
                });
    }

    private Recipe saveRecipeAndCapture(
            List<MultipartFile> additionalImages,
            MultipartFile uploadedVideo) {

        mockSuccessfulSave();

        TransactionSynchronizationManager.initSynchronization();

        try {

            recipeService.createRecipe(
                    "testuser",
                    request,
                    image,
                    additionalImages,
                    uploadedVideo);

            ArgumentCaptor<Recipe> captor =
                    ArgumentCaptor.forClass(Recipe.class);

            verify(recipeRepository).save(captor.capture());

            return captor.getValue();

        } finally {

            TransactionSynchronizationManager
                    .clearSynchronization();
        }
    }

    private void assertInvalidMedia(
            List<MultipartFile> additionalImages,
            MultipartFile uploadedVideo,
            String expectedMessage) {

        mockValidRecipeData();

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeService.createRecipe(
                        "testuser",
                        request,
                        image,
                        additionalImages,
                        uploadedVideo));

        assertEquals(
                HttpStatus.BAD_REQUEST,
                exception.getStatusCode());

        assertEquals(
                expectedMessage,
                exception.getReason());

        verify(recipeRepository, never()).save(any());

        verifyNoInteractions(
                recipeImageService,
                recipeVideoService);
    }

    private void completeTransaction(int status) {

        for (TransactionSynchronization synchronization :
                TransactionSynchronizationManager
                        .getSynchronizations()) {

            synchronization.afterCompletion(status);
        }
    }

    @Test
    public void createRecipeWithAdditionalImages() {

        mockValidRecipeData();

        MockMultipartFile secondImage =
                new MockMultipartFile(
                        "additionalImages",
                        "second.png",
                        "image/png",
                        new byte[] {10, 11, 12});

        when(recipeImageService.saveImage(additionalImage))
                .thenReturn("additional.png");

        when(recipeImageService.saveImage(secondImage))
                .thenReturn("second.png");

        Recipe recipe = saveRecipeAndCapture(
                List.of(additionalImage, secondImage),
                null);

        assertEquals(
                List.of("additional.png", "second.png"),
                recipe.getAdditionalImages());

        assertEquals(
                "main.png",
                recipe.getMainImagePath());

        verifyNoInteractions(recipeVideoService);
    }

    @Test
    public void createRecipeWithUploadedVideo() {

        mockValidRecipeData();

        when(recipeVideoService.saveVideo(video))
                .thenReturn("recipe.mp4");

        Recipe recipe = saveRecipeAndCapture(
                List.of(), video);

        assertEquals(
                "recipe.mp4",
                recipe.getVideoPath());

        assertNull(recipe.getVideoUrl());
    }

    @Test
    public void createRecipeWithVideoLink() {

        mockValidRecipeData();

        request.setVideoUrl(
                "https://example.com/video.mp4");

        Recipe recipe = saveRecipeAndCapture(
                List.of(), null);

        assertEquals(
                "https://example.com/video.mp4",
                recipe.getVideoUrl());

        assertNull(recipe.getVideoPath());

        verifyNoInteractions(recipeVideoService);
    }

    @Test
    public void createRecipeWithOriginAndStory() {

        mockValidRecipeData();

        request.setOriginCountry("Italy");
        request.setOriginRegion("Campania");
        request.setOriginCity("Naples");

        request.setStory(
                "Traditional Neapolitan pizza.");

        Recipe recipe = saveRecipeAndCapture(
                List.of(), null);

        assertEquals("Italy", recipe.getOriginCountry());
        assertEquals("Campania", recipe.getOriginRegion());
        assertEquals("Naples", recipe.getOriginCity());

        assertEquals(
                "Traditional Neapolitan pizza.",
                recipe.getStory());

        assertEquals(
                "Vojvodina",
                recipe.getAuthorRegion());
    }

    @Test
    public void createRecipeWithoutOptionalMedia() {

        mockValidRecipeData();

        Recipe recipe = saveRecipeAndCapture(
                null, null);

        assertTrue(recipe.getAdditionalImages().isEmpty());

        assertNull(recipe.getVideoPath());
        assertNull(recipe.getVideoUrl());
        assertNull(recipe.getOriginCountry());
        assertNull(recipe.getOriginRegion());
        assertNull(recipe.getOriginCity());
        assertNull(recipe.getStory());

        verifyNoInteractions(recipeVideoService);
    }

    @Test
    public void normalizeBlankOptionalFields() {

        mockValidRecipeData();

        request.setOriginCountry("   ");
        request.setOriginRegion("");
        request.setOriginCity("   ");
        request.setStory("   ");
        request.setVideoUrl("   ");

        Recipe recipe = saveRecipeAndCapture(
                List.of(), null);

        assertNull(recipe.getOriginCountry());
        assertNull(recipe.getOriginRegion());
        assertNull(recipe.getOriginCity());
        assertNull(recipe.getStory());
        assertNull(recipe.getVideoUrl());
    }

    @Test
    public void trimOptionalTextFields() {

        mockValidRecipeData();

        request.setOriginCountry("  Italy  ");
        request.setOriginRegion("  Campania  ");
        request.setOriginCity("  Naples  ");
        request.setStory("  Traditional pizza.  ");

        request.setVideoUrl(
                "  https://example.com/video.mp4  ");

        Recipe recipe = saveRecipeAndCapture(
                List.of(), null);

        assertEquals("Italy", recipe.getOriginCountry());
        assertEquals("Campania", recipe.getOriginRegion());
        assertEquals("Naples", recipe.getOriginCity());

        assertEquals(
                "Traditional pizza.",
                recipe.getStory());

        assertEquals(
                "https://example.com/video.mp4",
                recipe.getVideoUrl());
    }

    @Test
    public void rejectTooManyAdditionalImages() {

        assertInvalidMedia(
                Collections.nCopies(11, additionalImage),
                null,
                "Možete dodati najviše 10 dodatnih fotografija.");
    }

    @Test
    public void acceptMaximumNumberOfAdditionalImages() {

        mockValidRecipeData();

        when(recipeImageService.saveImage(additionalImage))
                .thenAnswer(invocation ->
                        java.util.UUID.randomUUID() + ".png");

        Recipe recipe = saveRecipeAndCapture(
                Collections.nCopies(10, additionalImage),
                null);

        assertEquals(
                10, recipe.getAdditionalImages().size());

        verify(recipeImageService, times(10))
                .saveImage(additionalImage);
    }

    @Test
    public void rejectEmptyAdditionalImage() {

        MockMultipartFile emptyImage =
                new MockMultipartFile(
                        "additionalImages",
                        "empty.png",
                        "image/png",
                        new byte[0]);

        assertInvalidMedia(
                List.of(emptyImage),
                null,
                "Dodatna fotografija ne sme biti prazna.");
    }

    @Test
    public void rejectEmptyVideo() {

        MockMultipartFile emptyVideo =
                new MockMultipartFile(
                        "video",
                        "empty.mp4",
                        "video/mp4",
                        new byte[0]);

        assertInvalidMedia(
                List.of(),
                emptyVideo,
                "Izabrani video je prazan.");
    }

    @Test
    public void rejectVideoFileAndLinkTogether() {

        request.setVideoUrl(
                "https://example.com/video.mp4");

        assertInvalidMedia(
                List.of(),
                video,
                "Izaberite video-fajl ili unesite link, ne oba.");
    }

    @Test
    public void rejectInvalidVideoLink() {

        request.setVideoUrl("invalid-link");

        assertInvalidMedia(
                List.of(),
                null,
                "Unesite ispravan link do videa.");
    }

    @Test
    public void rejectUnsupportedVideoLinkProtocol() {

        request.setVideoUrl(
                "ftp://example.com/video.mp4");

        assertInvalidMedia(
                List.of(),
                null,
                "Unesite ispravan link do videa.");
    }

    @Test
    public void rejectJavascriptVideoLink() {

        request.setVideoUrl("javascript:alert(1)");

        assertInvalidMedia(
                List.of(),
                null,
                "Unesite ispravan link do videa.");
    }

    @Test
    public void rejectVideoLinkWithUserInformation() {

        request.setVideoUrl(
                "https://user:password@example.com/video");

        assertInvalidMedia(
                List.of(),
                null,
                "Unesite ispravan link do videa.");
    }

    @Test
    public void deleteAllSavedMediaOnRollback() {

        mockValidRecipeData();

        when(recipeImageService.saveImage(image))
                .thenReturn("main.png");

        when(recipeImageService.saveImage(additionalImage))
                .thenReturn("additional.png");

        when(recipeVideoService.saveVideo(video))
                .thenReturn("recipe.mp4");

        when(recipeRepository.save(any(Recipe.class)))
                .thenThrow(
                        new IllegalStateException("Database error"));

        TransactionSynchronizationManager.initSynchronization();

        try {

            assertThrows(
                    IllegalStateException.class,
                    () -> recipeService.createRecipe(
                            "testuser",
                            request,
                            image,
                            List.of(additionalImage),
                            video));

            completeTransaction(
                    TransactionSynchronization.STATUS_ROLLED_BACK);

            verify(recipeImageService)
                    .deleteImage("main.png");

            verify(recipeImageService)
                    .deleteImage("additional.png");

            verify(recipeVideoService)
                    .deleteVideo("recipe.mp4");

        } finally {

            TransactionSynchronizationManager
                    .clearSynchronization();
        }
    }

    @Test
    public void deleteSavedImagesWhenVideoUploadFails() {

        mockValidRecipeData();

        when(recipeImageService.saveImage(image))
                .thenReturn("main.png");

        when(recipeImageService.saveImage(additionalImage))
                .thenReturn("additional.png");

        when(recipeVideoService.saveVideo(video))
                .thenThrow(new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid video"));

        TransactionSynchronizationManager.initSynchronization();

        try {

            assertThrows(
                    ResponseStatusException.class,
                    () -> recipeService.createRecipe(
                            "testuser",
                            request,
                            image,
                            List.of(additionalImage),
                            video));

            completeTransaction(
                    TransactionSynchronization.STATUS_ROLLED_BACK);

            verify(recipeImageService)
                    .deleteImage("main.png");

            verify(recipeImageService)
                    .deleteImage("additional.png");

            verify(recipeRepository, never()).save(any());

            verify(recipeVideoService, never())
                    .deleteVideo(anyString());

        } finally {

            TransactionSynchronizationManager
                    .clearSynchronization();
        }
    }

    @Test
    public void preserveSavedMediaAfterCommit() {

        mockValidRecipeData();
        mockSuccessfulSave();

        when(recipeImageService.saveImage(additionalImage))
                .thenReturn("additional.png");

        when(recipeVideoService.saveVideo(video))
                .thenReturn("recipe.mp4");

        TransactionSynchronizationManager.initSynchronization();

        try {

            recipeService.createRecipe(
                    "testuser",
                    request,
                    image,
                    List.of(additionalImage),
                    video);

            completeTransaction(
                    TransactionSynchronization.STATUS_COMMITTED);

            verify(recipeImageService, never())
                    .deleteImage(anyString());

            verify(recipeVideoService, never())
                    .deleteVideo(anyString());

        } finally {

            TransactionSynchronizationManager
                    .clearSynchronization();
        }
    }

    @Test
    public void returnRecipeDetailsWithMediaAndOrigin() {

        Recipe recipe = createTestRecipe();

        recipe.setOriginCountry("Italy");
        recipe.setOriginRegion("Campania");
        recipe.setOriginCity("Naples");
        recipe.setStory("Traditional pizza.");

        recipe.addAdditionalImage("first.png");
        recipe.addAdditionalImage("second.png");

        recipe.setVideoPath("recipe.mp4");

        when(recipeRepository.findByIdAndRemovedFalse(10L))
                .thenReturn(Optional.of(recipe));

        RecipeDetailsResponse response =
                recipeService.getRecipeById(10L);

        assertEquals("Italy", response.originCountry());
        assertEquals("Campania", response.originRegion());
        assertEquals("Naples", response.originCity());

        assertEquals(
                "Traditional pizza.",
                response.story());

        assertEquals(
                List.of(
                        "/api/recipes/10/images/0",
                        "/api/recipes/10/images/1"),
                response.additionalImageUrls());

        assertEquals(
                "/api/recipes/10/video",
                response.uploadedVideoUrl());

        assertNull(response.videoUrl());
    }

    @Test
    public void returnRecipeDetailsWithExternalVideoLink() {

        Recipe recipe = createTestRecipe();

        recipe.setVideoUrl(
                "https://example.com/video.mp4");

        when(recipeRepository.findByIdAndRemovedFalse(10L))
                .thenReturn(Optional.of(recipe));

        RecipeDetailsResponse response =
                recipeService.getRecipeById(10L);

        assertEquals(
                "https://example.com/video.mp4",
                response.videoUrl());

        assertNull(response.uploadedVideoUrl());
    }

    @Test
    public void returnRecipeDetailsWithoutOptionalMedia() {

        Recipe recipe = createTestRecipe();

        when(recipeRepository.findByIdAndRemovedFalse(10L))
                .thenReturn(Optional.of(recipe));

        RecipeDetailsResponse response =
                recipeService.getRecipeById(10L);

        assertTrue(response.additionalImageUrls().isEmpty());

        assertNull(response.originCountry());
        assertNull(response.originRegion());
        assertNull(response.originCity());
        assertNull(response.story());
        assertNull(response.videoUrl());
        assertNull(response.uploadedVideoUrl());
    }

    @Test
    public void loadAdditionalImageSuccessfully() {

        Recipe recipe = createTestRecipe();

        recipe.addAdditionalImage("additional.png");

        Resource resource = mock(Resource.class);

        when(recipeRepository.findByIdAndRemovedFalse(10L))
                .thenReturn(Optional.of(recipe));

        when(recipeImageService.loadImage("additional.png"))
                .thenReturn(resource);

        assertSame(
                resource,
                recipeService.getAdditionalImage(10L, 0));
    }

    @Test
    public void rejectInvalidAdditionalImageIndex() {

        Recipe recipe = createTestRecipe();

        recipe.addAdditionalImage("additional.png");

        when(recipeRepository.findByIdAndRemovedFalse(10L))
                .thenReturn(Optional.of(recipe));

        ResponseStatusException negativeIndex = assertThrows(
                ResponseStatusException.class,
                () -> recipeService.getAdditionalImage(10L, -1));

        ResponseStatusException invalidIndex = assertThrows(
                ResponseStatusException.class,
                () -> recipeService.getAdditionalImage(10L, 1));

        assertEquals(
                HttpStatus.NOT_FOUND,
                negativeIndex.getStatusCode());

        assertEquals(
                HttpStatus.NOT_FOUND,
                invalidIndex.getStatusCode());

        verifyNoInteractions(recipeImageService);
    }

    @Test
    public void loadUploadedVideoSuccessfully() {

        Recipe recipe = createTestRecipe();

        recipe.setVideoPath("recipe.mp4");

        Resource resource = mock(Resource.class);

        when(recipeRepository.findByIdAndRemovedFalse(10L))
                .thenReturn(Optional.of(recipe));

        when(recipeVideoService.loadVideo("recipe.mp4"))
                .thenReturn(resource);

        assertSame(
                resource,
                recipeService.getRecipeVideo(10L));
    }

    @Test
    public void rejectMissingUploadedVideo() {

        Recipe recipe = createTestRecipe();

        when(recipeRepository.findByIdAndRemovedFalse(10L))
                .thenReturn(Optional.of(recipe));

        when(recipeVideoService.loadVideo(null))
                .thenThrow(new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Video recepta nije pronađen."));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeService.getRecipeVideo(10L));

        assertEquals(
                HttpStatus.NOT_FOUND,
                exception.getStatusCode());
    }

    @Test
    public void rejectMediaAccessForRemovedRecipe() {

        when(recipeRepository.findByIdAndRemovedFalse(10L))
                .thenReturn(Optional.empty());

        ResponseStatusException imageException = assertThrows(
                ResponseStatusException.class,
                () -> recipeService.getAdditionalImage(10L, 0));

        ResponseStatusException videoException = assertThrows(
                ResponseStatusException.class,
                () -> recipeService.getRecipeVideo(10L));

        assertEquals(
                HttpStatus.NOT_FOUND,
                imageException.getStatusCode());

        assertEquals(
                HttpStatus.NOT_FOUND,
                videoException.getStatusCode());

        verifyNoInteractions(
                recipeImageService,
                recipeVideoService);
    }

    @Test
    public void allowAdminToLoadMediaOfRemovedRecipe() {

        mockAdmin();

        Recipe recipe = createTestRecipe();

        recipe.setRemoved(true);
        recipe.addAdditionalImage("additional.png");
        recipe.setVideoPath("recipe.mp4");

        Resource imageResource = mock(Resource.class);
        Resource videoResource = mock(Resource.class);

        when(recipeRepository.findById(10L))
                .thenReturn(Optional.of(recipe));

        when(recipeImageService.loadImage("additional.png"))
                .thenReturn(imageResource);

        when(recipeVideoService.loadVideo("recipe.mp4"))
                .thenReturn(videoResource);

        assertSame(
                imageResource,
                recipeService.getAdditionalImageForAdmin(
                        10L, 0, "admin"));

        assertSame(
                videoResource,
                recipeService.getRecipeVideoForAdmin(
                        10L, "admin"));
    }

    @Test
    public void rejectAdminMediaAccessForRegularUser() {

        when(userRepository.findByUsername("testuser"))
                .thenReturn(Optional.of(author));

        ResponseStatusException imageException = assertThrows(
                ResponseStatusException.class,
                () -> recipeService.getAdditionalImageForAdmin(
                        10L, 0, "testuser"));

        ResponseStatusException videoException = assertThrows(
                ResponseStatusException.class,
                () -> recipeService.getRecipeVideoForAdmin(
                        10L, "testuser"));

        assertEquals(
                HttpStatus.FORBIDDEN,
                imageException.getStatusCode());

        assertEquals(
                HttpStatus.FORBIDDEN,
                videoException.getStatusCode());

        verifyNoInteractions(
                recipeRepository,
                recipeImageService,
                recipeVideoService);
    }

    @Test
    public void returnAdminMediaUrlsForRemovedRecipe() {

        mockAdmin();

        Recipe recipe = createTestRecipe();

        recipe.setRemoved(true);
        recipe.addAdditionalImage("additional.png");
        recipe.setVideoPath("recipe.mp4");

        when(recipeRepository.findById(10L))
                .thenReturn(Optional.of(recipe));

        RecipeDetailsResponse response =
                recipeService.getRecipeByIdForAdmin(
                        10L, "admin");

        assertEquals(
                List.of("/api/admin/recipes/10/images/0"),
                response.additionalImageUrls());

        assertEquals(
                "/api/admin/recipes/10/video",
                response.uploadedVideoUrl());
    }
}
