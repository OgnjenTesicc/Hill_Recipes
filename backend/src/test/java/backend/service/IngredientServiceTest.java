package backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import backend.dto.IngredientRequest;
import backend.dto.IngredientResponse;
import backend.entity.Allergen;
import backend.entity.Ingredient;
import backend.entity.IngredientCategory;
import backend.entity.IngredientType;
import backend.repository.AllergenRepository;
import backend.repository.IngredientCategoryRepository;
import backend.repository.IngredientRepository;
import backend.repository.RecipeRepository;

@ExtendWith(MockitoExtension.class)
public class IngredientServiceTest {

    @Mock
    private IngredientRepository ingredientRepository;

    @Mock
    private IngredientCategoryRepository categoryRepository;

    @Mock
    private AllergenRepository allergenRepository;

    @Mock
    private RecipeRepository recipeRepository;

    @InjectMocks
    private IngredientService ingredientService;

    private IngredientCategory category() {
        IngredientCategory category = new IngredientCategory();
        category.setId(1L);
        category.setName("mlečni proizvodi");
        return category;
    }

    private Allergen allergen(Long id, String name) {
        Allergen allergen = new Allergen();
        allergen.setId(id);
        allergen.setName(name);
        return allergen;
    }

    @Test
    public void createLinksCategoryAndAllergens() {
        when(ingredientRepository.existsByNameIgnoreCase("sir")).thenReturn(false);
        when(categoryRepository.findById(1L)).thenReturn(Optional.of(category()));
        when(allergenRepository.findAllById(Set.of(2L))).thenReturn(List.of(allergen(2L, "mleko")));
        when(ingredientRepository.save(any(Ingredient.class))).thenAnswer(call -> call.getArgument(0));

        IngredientResponse response = ingredientService.create(
                new IngredientRequest("sir", 1L, "g", IngredientType.GENERIC, null, Set.of(2L)));

        assertEquals("sir", response.name());
        assertEquals("mlečni proizvodi", response.categoryName());
        assertEquals(1, response.allergens().size());
        assertEquals("mleko", response.allergens().get(0).name());
    }

    @Test
    public void colourIsKeptOnlyForBrandedIngredients() {
        when(ingredientRepository.existsByNameIgnoreCase("sir")).thenReturn(false);
        when(categoryRepository.findById(1L)).thenReturn(Optional.of(category()));
        when(ingredientRepository.save(any(Ingredient.class))).thenAnswer(call -> call.getArgument(0));

        IngredientResponse response = ingredientService.create(
                new IngredientRequest("sir", 1L, "g", IngredientType.GENERIC, "#c62828", null));

        assertNull(response.textColor());
    }

    @Test
    public void createRejectsDuplicateName() {
        when(ingredientRepository.existsByNameIgnoreCase("sir")).thenReturn(true);

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> ingredientService.create(
                        new IngredientRequest("sir", 1L, "g", IngredientType.GENERIC, null, null)));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(ingredientRepository, never()).save(any());
    }

    @Test
    public void createRejectsUnknownCategory() {
        when(ingredientRepository.existsByNameIgnoreCase("sir")).thenReturn(false);
        when(categoryRepository.findById(7L)).thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> ingredientService.create(
                        new IngredientRequest("sir", 7L, "g", IngredientType.GENERIC, null, null)));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
    }

    @Test
    public void createRejectsUnknownAllergen() {
        when(ingredientRepository.existsByNameIgnoreCase("sir")).thenReturn(false);
        when(categoryRepository.findById(1L)).thenReturn(Optional.of(category()));
        when(allergenRepository.findAllById(Set.of(2L, 3L))).thenReturn(List.of(allergen(2L, "mleko")));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> ingredientService.create(
                        new IngredientRequest("sir", 1L, "g", IngredientType.GENERIC, null, Set.of(2L, 3L))));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
    }

    @Test
    public void deleteOfMissingIngredientReturnsNotFound() {
        when(ingredientRepository.findById(4L)).thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> ingredientService.delete(4L));

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
    }

    @Test
    public void deleteRejectsIngredientUsedInRecipe() {
        Ingredient ingredient = new Ingredient();
        when(ingredientRepository.findById(5L)).thenReturn(Optional.of(ingredient));
        when(recipeRepository.existsByIngredients_Ingredient_Id(5L)).thenReturn(true);

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> ingredientService.delete(5L));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(ingredientRepository, never()).delete(any());
    }

    @Test
    public void deleteRemovesIngredientThatIsNotUsedInRecipe() {
        Ingredient ingredient = new Ingredient();
        when(ingredientRepository.findById(5L)).thenReturn(Optional.of(ingredient));
        when(recipeRepository.existsByIngredients_Ingredient_Id(5L)).thenReturn(false);

        ingredientService.delete(5L);

        verify(ingredientRepository).delete(ingredient);
    }
}
