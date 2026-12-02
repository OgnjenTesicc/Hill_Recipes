package backend.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import backend.dto.AllergenResponse;
import backend.dto.CategoryResponse;
import backend.dto.IngredientResponse;
import backend.dto.RecipeTypeResponse;
import backend.entity.RecipeTypeKind;
import backend.service.AllergenService;
import backend.service.IngredientCategoryService;
import backend.service.IngredientService;
import backend.service.RecipeTypeService;

/**
 * Predefined lists (types, categories, allergens, ingredients) for every
 * logged in user. Administrators manage them under /api/admin.
 */
@RestController
@RequestMapping("/api/lists")
public class ListController {

    private final RecipeTypeService recipeTypeService;
    private final IngredientCategoryService categoryService;
    private final AllergenService allergenService;
    private final IngredientService ingredientService;

    public ListController(RecipeTypeService recipeTypeService, IngredientCategoryService categoryService,
            AllergenService allergenService, IngredientService ingredientService) {
        this.recipeTypeService = recipeTypeService;
        this.categoryService = categoryService;
        this.allergenService = allergenService;
        this.ingredientService = ingredientService;
    }

    @GetMapping("/recipe-types")
    public ResponseEntity<List<RecipeTypeResponse>> recipeTypes(@RequestParam("kind") RecipeTypeKind kind) {
        return ResponseEntity.ok(recipeTypeService.listByKind(kind));
    }

    @GetMapping("/ingredient-categories")
    public ResponseEntity<List<CategoryResponse>> categories() {
        return ResponseEntity.ok(categoryService.listAll());
    }

    @GetMapping("/allergens")
    public ResponseEntity<List<AllergenResponse>> allergens() {
        return ResponseEntity.ok(allergenService.listAll());
    }

    @GetMapping("/ingredients")
    public ResponseEntity<List<IngredientResponse>> ingredients() {
        return ResponseEntity.ok(ingredientService.listAll());
    }
}
