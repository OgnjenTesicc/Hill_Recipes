
package backend.controller;

import java.security.Principal;

import org.springframework.core.io.Resource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import backend.dto.RecipeDetailsResponse;
import backend.service.RecipeService;

@RestController
@RequestMapping("/api/admin/recipes")
public class AdminRecipeController {

    private final RecipeService recipeService;

    public AdminRecipeController(RecipeService recipeService) {
        this.recipeService = recipeService;
    }

    @GetMapping("/{id}")
    public ResponseEntity<RecipeDetailsResponse> getRecipeById(
            @PathVariable("id") Long id,
            Principal principal) {

        return ResponseEntity.ok(
                recipeService.getRecipeByIdForAdmin(
                        id, principal.getName()));
    }

    @GetMapping("/{id}/image")
    public ResponseEntity<Resource> getRecipeImage(
            @PathVariable("id") Long id,
            Principal principal) {

        Resource image = recipeService.getRecipeImageForAdmin(
                id, principal.getName());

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
            @PathVariable("index") int index,
            Principal principal) {

        Resource image =
                recipeService.getAdditionalImageForAdmin(
                        id, index, principal.getName());

        MediaType contentType = image.getFilename().endsWith(".png")
                ? MediaType.IMAGE_PNG
                : MediaType.IMAGE_JPEG;

        return ResponseEntity.ok()
                .contentType(contentType)
                .body(image);
    }

    @GetMapping("/{id}/video")
    public ResponseEntity<Resource> getRecipeVideo(
            @PathVariable("id") Long id,
            Principal principal) {

        Resource video =
                recipeService.getRecipeVideoForAdmin(
                        id, principal.getName());

        return ResponseEntity.ok()
                .contentType(MediaType.valueOf("video/mp4"))
                .body(video);
    }

    @GetMapping("/{id}/steps/{stepOrder}/images/{imageIndex}")
    public ResponseEntity<Resource> getStepImage(
            @PathVariable("id") Long id,
            @PathVariable("stepOrder") int stepOrder,
            @PathVariable("imageIndex") int imageIndex,
            Principal principal) {

        Resource image = recipeService.getStepImageForAdmin(
                id, stepOrder, imageIndex, principal.getName());

        MediaType contentType = image.getFilename().endsWith(".png")
                ? MediaType.IMAGE_PNG
                : MediaType.IMAGE_JPEG;

        return ResponseEntity.ok()
                .contentType(contentType)
                .body(image);
    }
}
