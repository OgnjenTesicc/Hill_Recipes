package backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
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
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import backend.dto.RecipePageResponse;
import backend.dto.RecipeSearchFilters;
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

    private static RecipeSearchFilters filters(String name, Integer minTime, Integer maxTime) {
        return new RecipeSearchFilters(name, minTime, maxTime, null, null, null, null);
    }

    // The conditions themselves are checked in RecipeSearchIntegrationTest.
    private static Specification<Recipe> anyFilter() {
        return any();
    }

    @Test
    public void searchReturnsMatchingRecipesWithPageInfo() {
        Pageable pageable = PageRequest.of(0, 12);
        when(recipeRepository.findAll(anyFilter(), any(Pageable.class)))
                .thenReturn(new PageImpl<>(
                        List.of(recipe(10L, "Pita sa sirom"), recipe(11L, "Pita od jabuka")),
                        pageable, 2));

        RecipePageResponse response = recipeSearchService.search(filters("pita", null, null), 0, 12);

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
    public void searchUsesThePageAndSortsNewestFirst() {
        when(recipeRepository.findAll(anyFilter(), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of()));

        recipeSearchService.search(filters("pita", null, null), 2, 6);

        ArgumentCaptor<Pageable> captor = ArgumentCaptor.forClass(Pageable.class);
        verify(recipeRepository).findAll(anyFilter(), captor.capture());
        Pageable used = captor.getValue();
        assertEquals(2, used.getPageNumber());
        assertEquals(6, used.getPageSize());
        assertEquals(Sort.Direction.DESC, used.getSort().getOrderFor("createdAt").getDirection());
        assertEquals(Sort.Direction.DESC, used.getSort().getOrderFor("id").getDirection());
    }

    @Test
    public void emptyOrMissingNameSearchesAllRecipes() {
        when(recipeRepository.findAll(anyFilter(), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(recipe(1L, "Gulaš"))));

        assertEquals(1, recipeSearchService.search(filters("   ", null, null), 0, 12).content().size());
        assertEquals(1, recipeSearchService.search(filters(null, null, null), 0, 12).content().size());
    }

    @Test
    public void searchWithNoResultsReturnsEmptyPage() {
        when(recipeRepository.findAll(anyFilter(), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(), PageRequest.of(0, 12), 0));

        RecipePageResponse response = recipeSearchService.search(filters("xyz", null, null), 0, 12);

        assertTrue(response.content().isEmpty());
        assertEquals(0, response.totalElements());
    }

    @Test
    public void searchRejectsInvalidPagination() {
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(ResponseStatusException.class,
                () -> recipeSearchService.search(filters("pita", null, null), -1, 12)).getStatusCode());
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(ResponseStatusException.class,
                () -> recipeSearchService.search(filters("pita", null, null), 0, 0)).getStatusCode());
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(ResponseStatusException.class,
                () -> recipeSearchService.search(filters("pita", null, null), 0, 51)).getStatusCode());

        verify(recipeRepository, never()).findAll(anyFilter(), any(Pageable.class));
    }

    @Test
    public void searchRejectsTooLongName() {
        String tooLong = "a".repeat(RecipeSearchService.MAX_NAME_LENGTH + 1);

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> recipeSearchService.search(filters(tooLong, null, null), 0, 12));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verify(recipeRepository, never()).findAll(anyFilter(), any(Pageable.class));
    }

    @Test
    public void searchRejectsInvalidTimeLimits() {
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(ResponseStatusException.class,
                () -> recipeSearchService.search(filters("pita", -1, null), 0, 12)).getStatusCode());
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(ResponseStatusException.class,
                () -> recipeSearchService.search(filters("pita", null, -1), 0, 12)).getStatusCode());
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(ResponseStatusException.class,
                () -> recipeSearchService.search(filters("pita", 120, 10), 0, 12)).getStatusCode());

        verify(recipeRepository, never()).findAll(anyFilter(), any(Pageable.class));
    }

    @Test
    public void filtersTrimTheNameAndReplaceMissingListsWithEmptyOnes() {
        RecipeSearchFilters filters = filters("   pita  ", null, null);

        assertEquals("pita", filters.name());
        assertTrue(filters.mealTypeIds().isEmpty());
        assertTrue(filters.dishTypeIds().isEmpty());
        assertTrue(filters.dietTypeIds().isEmpty());
        assertTrue(filters.withoutAllergenIds().isEmpty());
    }
}
