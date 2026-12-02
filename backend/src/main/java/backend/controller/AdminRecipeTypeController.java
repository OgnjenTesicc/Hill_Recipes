package backend.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import backend.dto.PageResponse;
import backend.dto.RecipeTypeRequest;
import backend.dto.RecipeTypeResponse;
import backend.entity.RecipeTypeKind;
import backend.service.RecipeTypeService;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/admin/recipe-types")
public class AdminRecipeTypeController {

    private final RecipeTypeService recipeTypeService;

    public AdminRecipeTypeController(RecipeTypeService recipeTypeService) {
        this.recipeTypeService = recipeTypeService;
    }

    @GetMapping
    public ResponseEntity<PageResponse<RecipeTypeResponse>> search(
            @RequestParam("kind") RecipeTypeKind kind,
            @RequestParam(name = "q", defaultValue = "") String query,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size,
            @RequestParam(name = "sort", defaultValue = "name") String sort,
            @RequestParam(name = "dir", defaultValue = "asc") String dir) {

        return ResponseEntity.ok(recipeTypeService.search(kind, query, page, size, sort, dir));
    }

    @PostMapping
    public ResponseEntity<RecipeTypeResponse> create(@Valid @RequestBody RecipeTypeRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(recipeTypeService.create(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<RecipeTypeResponse> update(@PathVariable("id") Long id,
            @Valid @RequestBody RecipeTypeRequest request) {
        return ResponseEntity.ok(recipeTypeService.update(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable("id") Long id) {
        recipeTypeService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
