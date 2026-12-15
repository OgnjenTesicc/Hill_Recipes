package backend.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import backend.dto.RecipePageResponse;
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
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "12") int size) {
        return ResponseEntity.ok(recipeSearchService.search(name, minTime, maxTime, page, size));
    }
}
