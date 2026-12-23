package backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Set;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import backend.dto.PageResponse;
import backend.dto.RecipeAnalysisResponse;
import backend.entity.Ingredient;
import backend.entity.Recipe;
import backend.entity.RecipeIngredient;
import backend.entity.RecipeType;
import backend.entity.User;
import backend.repository.RecipeAnalysisRepository;

@ExtendWith(MockitoExtension.class)
public class RecipeAnalysisServiceTest {

    @Mock
    private RecipeAnalysisRepository recipeAnalysisRepository;

    @InjectMocks
    private RecipeAnalysisService recipeAnalysisService;

    private static RecipeIngredient used(Long id, String name) {
        Ingredient ingredient = new Ingredient();
        ingredient.setId(id);
        ingredient.setName(name);

        RecipeIngredient used = new RecipeIngredient();
        used.setIngredient(ingredient);
        return used;
    }

    private static Recipe recipe(Long id, String name, RecipeIngredient... ingredients) {
        User author = new User();
        author.setUsername("marko");

        Recipe recipe = new Recipe();
        recipe.setId(id);
        recipe.setName(name);
        recipe.setAuthor(author);
        recipe.setMealType(new RecipeType());
        recipe.setDishType(new RecipeType());
        recipe.setDietType(new RecipeType());
        for (RecipeIngredient ingredient : ingredients) {
            recipe.addIngredient(ingredient);
        }
        return recipe;
    }

    private void assertBadRequest(Set<Long> ingredients, int maxMissing, int page, int size) {
        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> recipeAnalysisService.analyze(ingredients, maxMissing, page, size));
        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
    }

    @Test
    public void analyzeReturnsTheMissingIngredientsInTheOrderOfTheQuery() {
        PageRequest pageable = PageRequest.of(0, 12);
        when(recipeAnalysisRepository.findIdsByMissingIngredients(Set.of(1L), 2, pageable))
                .thenReturn(new PageImpl<>(List.of(20L, 10L), pageable, 2));
        when(recipeAnalysisRepository.findWithIngredients(List.of(20L, 10L))).thenReturn(List.of(
                recipe(10L, "Palačinke", used(1L, "brašno"), used(3L, "mleko"), used(2L, "jaja")),
                recipe(20L, "Pogača", used(1L, "brašno"))));

        PageResponse<RecipeAnalysisResponse> response = recipeAnalysisService.analyze(Set.of(1L), 2, 0, 12);

        assertEquals(2, response.totalElements());

        RecipeAnalysisResponse first = response.content().get(0);
        assertEquals("Pogača", first.recipe().name());
        assertEquals(0, first.missingCount());
        assertTrue(first.missingIngredients().isEmpty());

        RecipeAnalysisResponse second = response.content().get(1);
        assertEquals("Palačinke", second.recipe().name());
        assertEquals(2, second.missingCount());
        assertEquals(List.of("jaja", "mleko"), second.missingIngredients());
    }

    @Test
    public void analyzeWithNoResultsDoesNotLoadRecipes() {
        PageRequest pageable = PageRequest.of(0, 12);
        when(recipeAnalysisRepository.findIdsByMissingIngredients(Set.of(1L), 0, pageable))
                .thenReturn(new PageImpl<>(List.of(), pageable, 0));

        assertTrue(recipeAnalysisService.analyze(Set.of(1L), 0, 0, 12).content().isEmpty());
        verify(recipeAnalysisRepository, never()).findWithIngredients(any());
    }

    @Test
    public void analyzeRejectsInvalidValues() {
        assertBadRequest(Set.of(), 2, 0, 12);
        assertBadRequest(Set.of(1L), -1, 0, 12);
        assertBadRequest(Set.of(1L), 2, -1, 12);
        assertBadRequest(Set.of(1L), 2, 0, 0);
        assertBadRequest(Set.of(1L), 2, 0, 51);

        verifyNoInteractions(recipeAnalysisRepository);
    }
}
