
package backend.controller;

import java.security.Principal;
import java.util.List;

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
import backend.dto.RecipeDetailsResponse;
import backend.dto.RecipePageResponse;
import backend.dto.RecipeResponse;
import backend.service.RecipeService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PutMapping;
import backend.dto.UpdateRecipeRequest;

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
            MultipartFile image,

            @RequestParam(value = "additionalImages", required = false)
            List<MultipartFile> additionalImages,

            @RequestParam(value = "video", required = false)
            MultipartFile video) {

        RecipeResponse response = recipeService.createRecipe(
                principal.getName(),
                request,
                image,
                additionalImages,
                video);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    @PutMapping(
            value = "/{id}",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<RecipeResponse> updateRecipe(
            @PathVariable("id") Long id,
            Principal principal,
            @Valid @ModelAttribute UpdateRecipeRequest request,

            @RequestParam(value = "image", required = false)
            MultipartFile image,

            @RequestParam(value = "additionalImages", required = false)
            List<MultipartFile> additionalImages,

            @RequestParam(value = "video", required = false)
            MultipartFile video) {

        RecipeResponse response = recipeService.updateRecipe(
                id,
                principal.getName(),
                request,
                image,
                additionalImages,
                video);

        return ResponseEntity.ok(response);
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

        return ResponseEntity.ok(
                recipeService.getRecipeById(id));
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

    @GetMapping("/{id}/images/{index}")
    public ResponseEntity<Resource> getAdditionalImage(
            @PathVariable("id") Long id,
            @PathVariable("index") int index) {

        Resource image = recipeService.getAdditionalImage(
                id, index);

        MediaType contentType = image.getFilename().endsWith(".png")
                ? MediaType.IMAGE_PNG
                : MediaType.IMAGE_JPEG;

        return ResponseEntity.ok()
                .contentType(contentType)
                .body(image);
    }

    @GetMapping("/{id}/video")
    public ResponseEntity<Resource> getRecipeVideo(
            @PathVariable("id") Long id) {

        Resource video = recipeService.getRecipeVideo(id);

        return ResponseEntity.ok()
                .contentType(MediaType.valueOf("video/mp4"))
                .body(video);
    }

    @GetMapping("/{id}/steps/{stepOrder}/images/{imageIndex}")
    public ResponseEntity<Resource> getStepImage(
            @PathVariable("id") Long id,
            @PathVariable("stepOrder") int stepOrder,
            @PathVariable("imageIndex") int imageIndex) {

        Resource image = recipeService.getStepImage(
                id, stepOrder, imageIndex);

        MediaType contentType = image.getFilename().endsWith(".png")
                ? MediaType.IMAGE_PNG
                : MediaType.IMAGE_JPEG;

        return ResponseEntity.ok()
                .contentType(contentType)
                .body(image);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteRecipe(
            @PathVariable("id") Long id,
            Principal principal) {

        recipeService.removeRecipeByAuthor(
                id, principal.getName());

        return ResponseEntity.noContent().build();
    }
}
