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

import backend.dto.RecipeTypeRequest;
import backend.dto.RecipeTypeResponse;
import backend.entity.RecipeType;
import backend.entity.RecipeTypeKind;
import backend.repository.RecipeTypeRepository;

@ExtendWith(MockitoExtension.class)
public class RecipeTypeServiceTest {

    @Mock
    private RecipeTypeRepository recipeTypeRepository;

    @InjectMocks
    private RecipeTypeService recipeTypeService;

    @Test
    public void createSavesTypeOfGivenKind() {
        when(recipeTypeRepository.existsByKindAndNameIgnoreCase(RecipeTypeKind.MEAL, "brunch"))
                .thenReturn(false);
        when(recipeTypeRepository.save(any(RecipeType.class))).thenAnswer(call -> call.getArgument(0));

        RecipeTypeResponse response = recipeTypeService
                .create(new RecipeTypeRequest(RecipeTypeKind.MEAL, " brunch "));

        assertEquals(RecipeTypeKind.MEAL, response.kind());
        assertEquals("brunch", response.name());
    }

    @Test
    public void createRejectsDuplicateInSameKind() {
        when(recipeTypeRepository.existsByKindAndNameIgnoreCase(RecipeTypeKind.DISH, "supa"))
                .thenReturn(true);

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> recipeTypeService.create(new RecipeTypeRequest(RecipeTypeKind.DISH, "supa")));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(recipeTypeRepository, never()).save(any());
    }

    @Test
    public void updateChangesOnlyTheName() {
        RecipeType type = new RecipeType();
        type.setId(1L);
        type.setKind(RecipeTypeKind.DIET);
        type.setName("posna");

        when(recipeTypeRepository.findById(1L)).thenReturn(Optional.of(type));
        when(recipeTypeRepository.existsByKindAndNameIgnoreCaseAndIdNot(RecipeTypeKind.DIET, "postna", 1L))
                .thenReturn(false);
        when(recipeTypeRepository.save(any(RecipeType.class))).thenAnswer(call -> call.getArgument(0));

        // The kind sent in the request is ignored, the type stays in its own group.
        RecipeTypeResponse response = recipeTypeService
                .update(1L, new RecipeTypeRequest(RecipeTypeKind.MEAL, "postna"));

        assertEquals(RecipeTypeKind.DIET, response.kind());
        assertEquals("postna", response.name());
    }

    @Test
    public void deleteOfMissingTypeReturnsNotFound() {
        when(recipeTypeRepository.findById(9L)).thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> recipeTypeService.delete(9L));

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
    }

    @Test
    public void deleteOfTypeUsedByRecipeIsRefused() {
        RecipeType type = new RecipeType();
        type.setId(2L);
        when(recipeTypeRepository.findById(2L)).thenReturn(Optional.of(type));
        when(recipeTypeRepository.countRecipesUsingType(2L)).thenReturn(1L);

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> recipeTypeService.delete(2L));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(recipeTypeRepository, never()).delete(any());
    }

    @Test
    public void deleteOfUnusedTypeRemovesIt() {
        RecipeType type = new RecipeType();
        type.setId(3L);
        when(recipeTypeRepository.findById(3L)).thenReturn(Optional.of(type));
        when(recipeTypeRepository.countRecipesUsingType(3L)).thenReturn(0L);

        recipeTypeService.delete(3L);

        verify(recipeTypeRepository).delete(type);
    }
}
