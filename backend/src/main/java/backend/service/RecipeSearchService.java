package backend.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import backend.dto.RecipePageResponse;
import backend.dto.RecipeResponse;
import backend.dto.RecipeSearchFilters;
import backend.entity.Recipe;
import backend.repository.RecipeRepository;
import backend.repository.RecipeSearchSpecification;

@Service
public class RecipeSearchService {

    static final int MAX_NAME_LENGTH = 100;
    static final int MAX_PAGE_SIZE = 50;

    private final RecipeRepository recipeRepository;

    public RecipeSearchService(RecipeRepository recipeRepository) {
        this.recipeRepository = recipeRepository;
    }

    /**
     * Searches recipes by name, preparation time, types and allergens. The name
     * only has to contain the given text (any letter case). A recipe matches a
     * type filter when it has any of the chosen types, and the allergen filter
     * when it contains none of the chosen allergens. The newest recipes come first.
     */
    @Transactional(readOnly = true)
    public RecipePageResponse search(RecipeSearchFilters filters, int page, int size) {
        if (page < 0 || size < 1 || size > MAX_PAGE_SIZE) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Neispravni parametri paginacije.");
        }

        if (filters.name().length() > MAX_NAME_LENGTH) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Naziv za pretragu može imati najviše " + MAX_NAME_LENGTH + " karaktera.");
        }

        Integer minTime = filters.minTime();
        Integer maxTime = filters.maxTime();
        if ((minTime != null && minTime < 0) || (maxTime != null && maxTime < 0)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Vreme pripreme ne može biti negativno.");
        }
        if (minTime != null && maxTime != null && minTime > maxTime) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Minimalno vreme ne može biti veće od maksimalnog.");
        }

        PageRequest pageable = PageRequest.of(page, size,
                Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id")));

        Page<RecipeResponse> recipes = recipeRepository
                .findAll(RecipeSearchSpecification.matching(filters), pageable)
                .map(RecipeSearchService::toResponse);

        return new RecipePageResponse(
                recipes.getContent(),
                recipes.getNumber(),
                recipes.getSize(),
                recipes.getTotalElements(),
                recipes.getTotalPages(),
                recipes.isLast());
    }

    private static RecipeResponse toResponse(Recipe recipe) {
        return new RecipeResponse(
                recipe.getId(),
                recipe.getName(),
                recipe.getAuthor().getUsername(),
                recipe.getMealType().getId(),
                recipe.getDishType().getId(),
                recipe.getDietType().getId(),
                recipe.getServings(),
                recipe.getPreparationTime(),
                "/api/recipes/" + recipe.getId() + "/image",
                recipe.getAuthorRegion(),
                recipe.getCreatedAt());
    }
}
