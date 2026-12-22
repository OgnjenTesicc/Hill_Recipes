package backend.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import backend.dto.RecipePageResponse;
import backend.dto.RecipeSearchFilters;
import backend.service.RecipeSearchService;

@RestController
@RequestMapping("/api/recipes")
public class RecipeSearchController {

    private final RecipeSearchService recipeSearchService;

    public RecipeSearchController(RecipeSearchService recipeSearchService) {
        this.recipeSearchService = recipeSearchService;
    }

    @GetMapping("/search")
    public ResponseEntity<RecipePageResponse> searchRecipes(
            @RequestParam(value = "name", defaultValue = "") String name,
            @RequestParam(value = "minTime", required = false) Integer minTime,
            @RequestParam(value = "maxTime", required = false) Integer maxTime,
            @RequestParam(value = "mealTypes", required = false) List<Long> mealTypes,
            @RequestParam(value = "dishTypes", required = false) List<Long> dishTypes,
            @RequestParam(value = "dietTypes", required = false) List<Long> dietTypes,
            @RequestParam(value = "withoutAllergens", required = false) List<Long> withoutAllergens,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "12") int size) {
        RecipeSearchFilters filters = new RecipeSearchFilters(
                name, minTime, maxTime, mealTypes, dishTypes, dietTypes, withoutAllergens);

        return ResponseEntity.ok(recipeSearchService.search(filters, page, size));
    }
}
