package backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import backend.dto.CategoryRequest;
import backend.dto.CategoryResponse;
import backend.entity.IngredientCategory;
import backend.repository.IngredientCategoryRepository;
import backend.repository.IngredientRepository;

@ExtendWith(MockitoExtension.class)
public class IngredientCategoryServiceTest {

    @Mock
    private IngredientCategoryRepository categoryRepository;

    @Mock
    private IngredientRepository ingredientRepository;

    @InjectMocks
    private IngredientCategoryService categoryService;

    @Test
    public void createSavesCategory() {
        when(categoryRepository.existsByNameIgnoreCase("voće")).thenReturn(false);
        when(categoryRepository.save(any(IngredientCategory.class))).thenAnswer(call -> call.getArgument(0));

        CategoryResponse response = categoryService.create(new CategoryRequest(" voće "));

        assertEquals("voće", response.name());
    }

    @Test
    public void createRejectsDuplicateName() {
        when(categoryRepository.existsByNameIgnoreCase("voće")).thenReturn(true);

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> categoryService.create(new CategoryRequest("voće")));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(categoryRepository, never()).save(any());
    }

    @Test
    public void deleteIsRefusedWhenCategoryHasIngredients() {
        IngredientCategory category = new IngredientCategory();
        category.setId(1L);

        when(categoryRepository.findById(1L)).thenReturn(Optional.of(category));
        when(ingredientRepository.countByCategoryId(1L)).thenReturn(2L);

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> categoryService.delete(1L));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(categoryRepository, never()).delete(any());
    }

    @Test
    public void deleteRemovesEmptyCategory() {
        IngredientCategory category = new IngredientCategory();
        category.setId(1L);

        when(categoryRepository.findById(1L)).thenReturn(Optional.of(category));
        when(ingredientRepository.countByCategoryId(1L)).thenReturn(0L);

        categoryService.delete(1L);

        verify(categoryRepository).delete(category);
    }
}
