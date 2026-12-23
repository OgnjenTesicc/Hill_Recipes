package backend.repository;

import java.util.ArrayList;
import java.util.List;

import org.springframework.data.jpa.domain.Specification;

import backend.dto.RecipeSearchFilters;
import backend.entity.Allergen;
import backend.entity.Ingredient;
import backend.entity.Recipe;
import backend.entity.RecipeIngredient;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;

/**
 * Builds the condition of the recipe search. Only the filters that are set
 * become a part of the query, and a recipe has to satisfy all of them.
 */
public final class RecipeSearchSpecification {

    private RecipeSearchSpecification() {
    }

    public static Specification<Recipe> matching(RecipeSearchFilters filters) {
        return (recipe, query, builder) -> {
            List<Predicate> conditions = new ArrayList<>();
            conditions.add(builder.isFalse(recipe.get("removed")));

            if (!filters.name().isEmpty()) {
                conditions.add(builder.like(
                        builder.upper(recipe.get("name")),
                        builder.upper(builder.literal("%" + escapeLike(filters.name()) + "%")),
                        '\\'));
            }
            if (filters.minTime() != null) {
                conditions.add(builder.greaterThanOrEqualTo(recipe.get("preparationTime"), filters.minTime()));
            }
            if (filters.maxTime() != null) {
                conditions.add(builder.lessThanOrEqualTo(recipe.get("preparationTime"), filters.maxTime()));
            }

            // Several values of one filter: the recipe has any of them.
            addTypeCondition(conditions, recipe, "mealType", filters.mealTypeIds());
            addTypeCondition(conditions, recipe, "dishType", filters.dishTypeIds());
            addTypeCondition(conditions, recipe, "dietType", filters.dietTypeIds());

            if (!filters.withoutAllergenIds().isEmpty()) {
                conditions.add(withoutAllergens(recipe, query, builder, filters.withoutAllergenIds()));
            }

            return builder.and(conditions.toArray(new Predicate[0]));
        };
    }

    private static void addTypeCondition(List<Predicate> conditions, Root<Recipe> recipe, String field,
            List<Long> typeIds) {
        if (!typeIds.isEmpty()) {
            conditions.add(recipe.get(field).get("id").in(typeIds));
        }
    }

    /** No ingredient of the recipe has any of the given allergens. */
    private static Predicate withoutAllergens(Root<Recipe> recipe, CriteriaQuery<?> query, CriteriaBuilder builder,
            List<Long> allergenIds) {
        Subquery<Long> withAllergen = query.subquery(Long.class);
        Root<RecipeIngredient> recipeIngredient = withAllergen.from(RecipeIngredient.class);
        Join<RecipeIngredient, Ingredient> ingredient = recipeIngredient.join("ingredient");
        Join<Ingredient, Allergen> allergen = ingredient.join("allergens");

        withAllergen.select(recipeIngredient.get("id")).where(
                builder.equal(recipeIngredient.get("recipe").get("id"), recipe.get("id")),
                allergen.get("id").in(allergenIds));

        return builder.not(builder.exists(withAllergen));
    }

    /** The signs % and _ have a special meaning in LIKE, here they are ordinary text. */
    private static String escapeLike(String text) {
        return text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}
