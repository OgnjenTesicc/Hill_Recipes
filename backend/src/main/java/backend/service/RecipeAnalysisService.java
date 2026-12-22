package backend.service;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import backend.dto.PageResponse;
import backend.dto.RecipeAnalysisResponse;
import backend.entity.Recipe;
import backend.repository.RecipeAnalysisRepository;

/** Finds the recipes that can be made with the ingredients that the user has. */
@Service
public class RecipeAnalysisService {

    private final RecipeAnalysisRepository recipeAnalysisRepository;

    public RecipeAnalysisService(RecipeAnalysisRepository recipeAnalysisRepository) {
        this.recipeAnalysisRepository = recipeAnalysisRepository;
    }

    /**
     * Returns the recipes that lack at most maxMissing of the given ingredients,
     * with the names of the missing ones. Recipes that can be made at once
     * (nothing is missing) come first.
     */
    @Transactional(readOnly = true)
    public PageResponse<RecipeAnalysisResponse> analyze(Set<Long> ingredientIds, int maxMissing, int page, int size) {
        if (page < 0 || size < 1 || size > RecipeSearchService.MAX_PAGE_SIZE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Neispravni parametri paginacije.");
        }
        if (ingredientIds.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Izaberite bar jednu namirnicu.");
        }
        if (maxMissing < 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Broj namirnica koje nedostaju ne može biti negativan.");
        }

        Page<Long> ids = recipeAnalysisRepository.findIdsByMissingIngredients(
                ingredientIds, maxMissing, PageRequest.of(page, size));
        if (ids.isEmpty()) {
            return new PageResponse<>(List.of(), page, size, ids.getTotalElements(), ids.getTotalPages());
        }

        Map<Long, Recipe> recipes = recipeAnalysisRepository.findWithIngredients(ids.getContent()).stream()
                .collect(Collectors.toMap(Recipe::getId, Function.identity()));

        // The order of the ids is kept, because the second query does not sort.
        return PageResponse.of(ids.map(id -> toResponse(recipes.get(id), ingredientIds)));
    }

    private static RecipeAnalysisResponse toResponse(Recipe recipe, Set<Long> ingredientIds) {
        List<String> missing = recipe.getIngredients().stream()
                .map(used -> used.getIngredient())
                .filter(ingredient -> !ingredientIds.contains(ingredient.getId()))
                .map(ingredient -> ingredient.getName())
                .sorted()
                .toList();

        return new RecipeAnalysisResponse(RecipeSearchService.toResponse(recipe), missing.size(), missing);
    }
}
