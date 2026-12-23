package backend.dto;

import java.util.List;

import backend.entity.PreparationType;

public record RecipeStepResponse(
        Long id,
        int stepOrder,
        String title,
        String description,
        PreparationType preparationType,
        Integer duration,
        List<String> imageUrls
) {
}