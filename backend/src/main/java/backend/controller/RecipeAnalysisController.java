package backend.controller;

import java.util.Set;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import backend.dto.PageResponse;
import backend.dto.RecipeAnalysisResponse;
import backend.service.RecipeAnalysisService;

@RestController
@RequestMapping("/api/recipes")
public class RecipeAnalysisController {

    private final RecipeAnalysisService recipeAnalysisService;

    public RecipeAnalysisController(RecipeAnalysisService recipeAnalysisService) {
        this.recipeAnalysisService = recipeAnalysisService;
    }

    @GetMapping("/analysis")
    public ResponseEntity<PageResponse<RecipeAnalysisResponse>> analyzeRecipes(
            @RequestParam("ingredients") Set<Long> ingredients,
            @RequestParam(value = "maxMissing", defaultValue = "0") int maxMissing,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "12") int size) {
        return ResponseEntity.ok(recipeAnalysisService.analyze(ingredients, maxMissing, page, size));
    }
}
