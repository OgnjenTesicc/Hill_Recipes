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

import backend.dto.AllergenRequest;
import backend.dto.AllergenResponse;
import backend.entity.Allergen;
import backend.repository.AllergenRepository;
import backend.repository.IngredientRepository;

@ExtendWith(MockitoExtension.class)
public class AllergenServiceTest {

    @Mock
    private AllergenRepository allergenRepository;

    @Mock
    private IngredientRepository ingredientRepository;

    @InjectMocks
    private AllergenService allergenService;

    @Test
    public void createSavesTrimmedName() {
        when(allergenRepository.existsByNameIgnoreCase("gluten")).thenReturn(false);
        when(allergenRepository.save(any(Allergen.class))).thenAnswer(call -> call.getArgument(0));

        AllergenResponse response = allergenService.create(new AllergenRequest("  gluten ", " Pšenica "));

        assertEquals("gluten", response.name());
        assertEquals("Pšenica", response.description());
    }

    @Test
    public void createRejectsDuplicateName() {
        when(allergenRepository.existsByNameIgnoreCase("mleko")).thenReturn(true);

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> allergenService.create(new AllergenRequest("mleko", null)));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(allergenRepository, never()).save(any());
    }

    @Test
    public void updateRejectsNameOfAnotherAllergen() {
        Allergen allergen = new Allergen();
        allergen.setId(1L);
        allergen.setName("jaja");

        when(allergenRepository.findById(1L)).thenReturn(Optional.of(allergen));
        when(allergenRepository.existsByNameIgnoreCaseAndIdNot("mleko", 1L)).thenReturn(true);

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> allergenService.update(1L, new AllergenRequest("mleko", null)));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
    }

    @Test
    public void updateOfMissingAllergenReturnsNotFound() {
        when(allergenRepository.findById(5L)).thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> allergenService.update(5L, new AllergenRequest("soja", null)));

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
    }

    @Test
    public void deleteIsRefusedWhenLinkedToIngredients() {
        Allergen allergen = new Allergen();
        allergen.setId(1L);

        when(allergenRepository.findById(1L)).thenReturn(Optional.of(allergen));
        when(ingredientRepository.countByAllergensId(1L)).thenReturn(3L);

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> allergenService.delete(1L));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(allergenRepository, never()).delete(any());
    }

    @Test
    public void deleteRemovesUnusedAllergen() {
        Allergen allergen = new Allergen();
        allergen.setId(1L);

        when(allergenRepository.findById(1L)).thenReturn(Optional.of(allergen));
        when(ingredientRepository.countByAllergensId(1L)).thenReturn(0L);

        allergenService.delete(1L);

        verify(allergenRepository).delete(allergen);
    }
}
