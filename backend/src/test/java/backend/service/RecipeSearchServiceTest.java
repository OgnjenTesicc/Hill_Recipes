package backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import backend.dto.RecipePageResponse;
import backend.entity.Recipe;
import backend.entity.RecipeType;
import backend.entity.RecipeTypeKind;
import backend.entity.User;
import backend.repository.RecipeRepository;

@ExtendWith(MockitoExtension.class)
public class RecipeSearchServiceTest {

    @Mock
    private RecipeRepository recipeRepository;

    @InjectMocks
    private RecipeSearchService recipeSearchService;

    private static RecipeType type(Long id, RecipeTypeKind kind) {
        RecipeType type = new RecipeType();
        type.setId(id);
        type.setKind(kind);
        return type;
    }

    private static Recipe recipe(Long id, String name) {
        User author = new User();
        author.setUsername("marko");

        Recipe recipe = new Recipe();
        recipe.setId(id);
        recipe.setName(name);
        recipe.setAuthor(author);
        recipe.setMealType(type(1L, RecipeTypeKind.MEAL));
        recipe.setDishType(type(2L, RecipeTypeKind.DISH));
        recipe.setDietType(type(3L, RecipeTypeKind.DIET));
        recipe.setServings(4);
        recipe.setPreparationTime(30);
        recipe.setMainImagePath("recipe.png");
        recipe.setAuthorRegion("Vojvodina");
        recipe.setCreatedAt(LocalDateTime.of(2026, 12, 1, 10, 0));
        return recipe;
    }

    @Test
    public void searchReturnsMatchingRecipesWithPageInfo() {
        Pageable pageable = PageRequest.of(0, 12);
        when(recipeRepository.findByRemovedFalseAndNameContainingIgnoreCaseAndPreparationTimeBetween(
                eq("pita"), eq(0), eq(Integer.MAX_VALUE), any(Pageable.class)))
                .thenReturn(new PageImpl<>(
                        List.of(recipe(10L, "Pita sa sirom"), recipe(11L, "Pita od jabuka")),
                        pageable, 2));

        RecipePageResponse response = recipeSearchService.search("pita", null, null, 0, 12);

        assertEquals(2, response.content().size());
        assertEquals("Pita sa sirom", response.content().get(0).name());
        assertEquals("marko", response.content().get(0).authorUsername());
        assertEquals("/api/recipes/10/image", response.content().get(0).mainImageUrl());
        assertEquals(2, response.totalElements());
        assertEquals(1, response.totalPages());
        assertEquals(0, response.page());
        assertTrue(response.last());
    }

    @Test
    public void searchTrimsTheNameAndSortsNewestFirst() {
        when(recipeRepository.findByRemovedFalseAndNameContainingIgnoreCaseAndPreparationTimeBetween(
                eq("pita"), eq(0), eq(Integer.MAX_VALUE), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of()));

        recipeSearchService.search("   pita  ", null, null, 2, 6);

        ArgumentCaptor<Pageable> captor = ArgumentCaptor.forClass(Pageable.class);
        verify(recipeRepository).findByRemovedFalseAndNameContainingIgnoreCaseAndPreparationTimeBetween(
                eq("pita"), eq(0), eq(Integer.MAX_VALUE), captor.capture());
        Pageable used = captor.getValue();
        assertEquals(2, used.getPageNumber());
        assertEquals(6, used.getPageSize());
        assertEquals(Sort.Direction.DESC, used.getSort().getOrderFor("createdAt").getDirection());
        assertEquals(Sort.Direction.DESC, used.getSort().getOrderFor("id").getDirection());
    }

    @Test
    public void emptyOrMissingNameSearchesAllRecipes() {
        when(recipeRepository.findByRemovedFalseAndNameContainingIgnoreCaseAndPreparationTimeBetween(
                eq(""), eq(0), eq(Integer.MAX_VALUE), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(recipe(1L, "Gulaš"))));

        assertEquals(1, recipeSearchService.search("   ", null, null, 0, 12).content().size());
        assertEquals(1, recipeSearchService.search(null, null, null, 0, 12).content().size());
    }

    @Test
    public void searchWithNoResultsReturnsEmptyPage() {
        when(recipeRepository.findByRemovedFalseAndNameContainingIgnoreCaseAndPreparationTimeBetween(
                eq("xyz"), eq(0), eq(Integer.MAX_VALUE), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(), PageRequest.of(0, 12), 0));

        RecipePageResponse response = recipeSearchService.search("xyz", null, null, 0, 12);

        assertTrue(response.content().isEmpty());
        assertEquals(0, response.totalElements());
    }

    @Test
    public void searchRejectsInvalidPagination() {
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(ResponseStatusException.class,
                () -> recipeSearchService.search("pita", null, null, -1, 12)).getStatusCode());
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(ResponseStatusException.class,
                () -> recipeSearchService.search("pita", null, null, 0, 0)).getStatusCode());
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(ResponseStatusException.class,
                () -> recipeSearchService.search("pita", null, null, 0, 51)).getStatusCode());

        verify(recipeRepository, never()).findByRemovedFalseAndNameContainingIgnoreCaseAndPreparationTimeBetween(
                any(), anyInt(), anyInt(), any());
    }

    @Test
    public void searchRejectsTooLongName() {
        String tooLong = "a".repeat(RecipeSearchService.MAX_NAME_LENGTH + 1);

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> recipeSearchService.search(tooLong, null, null, 0, 12));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verify(recipeRepository, never()).findByRemovedFalseAndNameContainingIgnoreCaseAndPreparationTimeBetween(
                any(), anyInt(), anyInt(), any());
    }

    @Test
    public void searchUsesBothTimeLimits() {
        when(recipeRepository.findByRemovedFalseAndNameContainingIgnoreCaseAndPreparationTimeBetween(
                eq("pita"), eq(10), eq(120), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(recipe(10L, "Pita sa sirom"))));

        assertEquals(1, recipeSearchService.search("pita", 10, 120, 0, 12).content().size());
    }

    @Test
    public void searchWorksWithOnlyMinimumTime() {
        when(recipeRepository.findByRemovedFalseAndNameContainingIgnoreCaseAndPreparationTimeBetween(
                eq("pita"), eq(10), eq(Integer.MAX_VALUE), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(recipe(10L, "Pita sa sirom"))));

        assertEquals(1, recipeSearchService.search("pita", 10, null, 0, 12).content().size());
    }

    @Test
    public void searchWorksWithOnlyMaximumTime() {
        when(recipeRepository.findByRemovedFalseAndNameContainingIgnoreCaseAndPreparationTimeBetween(
                eq("pita"), eq(0), eq(120), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(recipe(10L, "Pita sa sirom"))));

        assertEquals(1, recipeSearchService.search("pita", null, 120, 0, 12).content().size());
    }

    @Test
    public void searchRejectsInvalidTimeLimits() {
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(ResponseStatusException.class,
                () -> recipeSearchService.search("pita", -1, null, 0, 12)).getStatusCode());
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(ResponseStatusException.class,
                () -> recipeSearchService.search("pita", null, -1, 0, 12)).getStatusCode());
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(ResponseStatusException.class,
                () -> recipeSearchService.search("pita", 120, 10, 0, 12)).getStatusCode());

        verify(recipeRepository, never()).findByRemovedFalseAndNameContainingIgnoreCaseAndPreparationTimeBetween(
                any(), anyInt(), anyInt(), any());
    }
}
