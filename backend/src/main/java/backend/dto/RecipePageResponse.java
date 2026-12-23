package backend.dto;

import java.util.List;

public record RecipePageResponse(
        List<RecipeResponse> content,
        int page,
        int size,
        long totalElements,
        int totalPages,
        boolean last
) {
}