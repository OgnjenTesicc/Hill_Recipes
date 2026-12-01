package backend.dto;

import backend.entity.Allergen;

public record AllergenResponse(Long id, String name, String description) {

    public static AllergenResponse from(Allergen allergen) {
        return new AllergenResponse(allergen.getId(), allergen.getName(), allergen.getDescription());
    }
}
