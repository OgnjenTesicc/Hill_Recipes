package backend.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import backend.dto.IngredientResponse;
import backend.service.IngredientService;

@RestController
@RequestMapping("/api/recipes/ingredients")
public class RecipeIngredientController {

    private final IngredientService ingredientService;

    public RecipeIngredientController(
            IngredientService ingredientService) {

        this.ingredientService = ingredientService;
    }

    @GetMapping
    public ResponseEntity<List<IngredientResponse>> getIngredients() {

        return ResponseEntity.ok(ingredientService.listAll());
    }
}