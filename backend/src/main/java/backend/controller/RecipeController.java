package backend.controller;

import java.security.Principal;

import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import backend.dto.CreateRecipeRequest;
import backend.dto.RecipeResponse;
import backend.service.RecipeService;
import jakarta.validation.Valid;
import backend.dto.RecipePageResponse;
import backend.dto.RecipeDetailsResponse;

@RestController
@RequestMapping("/api/recipes")
public class RecipeController {

    private final RecipeService recipeService;

    public RecipeController(RecipeService recipeService) {
        this.recipeService = recipeService;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<RecipeResponse> createRecipe(
            Principal principal,
            @Valid @ModelAttribute CreateRecipeRequest request,
            @RequestParam(value = "image", required = false)
            MultipartFile image) {

        RecipeResponse response = recipeService.createRecipe(
                principal.getName(),
                request,
                image);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    @GetMapping("/author/{username}")
    public ResponseEntity<RecipePageResponse> getRecipesByAuthor(
            @PathVariable("username") String username,
            @RequestParam(value = "page", defaultValue = "0")
            int page,
            @RequestParam(value = "size", defaultValue = "6")
            int size) {

        return ResponseEntity.ok(
                recipeService.getRecipesByAuthor(
                        username, page, size));
    }

    @GetMapping("/{id}")
    public ResponseEntity<RecipeDetailsResponse> getRecipeById(
            @PathVariable("id") Long id) {

        return ResponseEntity.ok(recipeService.getRecipeById(id));
    }

    @GetMapping("/{id}/image")
    public ResponseEntity<Resource> getRecipeImage(
            @PathVariable("id") Long id) {

        Resource image = recipeService.getRecipeImage(id);

        MediaType contentType = image.getFilename().endsWith(".png")
                ? MediaType.IMAGE_PNG
                : MediaType.IMAGE_JPEG;

        return ResponseEntity.ok()
                .contentType(contentType)
                .body(image);
    }
}