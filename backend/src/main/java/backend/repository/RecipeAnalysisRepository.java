package backend.repository;

import java.util.Collection;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

import backend.entity.Recipe;

/** Queries that compare the ingredients of recipes with the ones the user has. */
public interface RecipeAnalysisRepository extends Repository<Recipe, Long> {

    /**
     * Ids of the recipes that lack at most the given number of ingredients. The
     * ones that lack the fewest come first, then the newest. A recipe without
     * any ingredient cannot be compared, so the join leaves it out.
     */
    @Query(value = """
            select r.id
            from Recipe r join r.ingredients i
            where r.removed = false
            group by r.id, r.createdAt
            having sum(case when i.ingredient.id in :ingredientIds then 0 else 1 end) <= :maxMissing
            order by sum(case when i.ingredient.id in :ingredientIds then 0 else 1 end),
                r.createdAt desc, r.id desc
            """, countQuery = """
            select count(r.id)
            from Recipe r
            where r.removed = false
                and r.ingredients is not empty
                and (select count(i.id) from RecipeIngredient i
                    where i.recipe.id = r.id and i.ingredient.id not in :ingredientIds) <= :maxMissing
            """)
    Page<Long> findIdsByMissingIngredients(@Param("ingredientIds") Collection<Long> ingredientIds,
            @Param("maxMissing") long maxMissing, Pageable pageable);

    /** Loads the recipes with their ingredients in one query. */
    @Query("""
            select distinct r
            from Recipe r join fetch r.ingredients i join fetch i.ingredient
            where r.id in :ids
            """)
    List<Recipe> findWithIngredients(@Param("ids") Collection<Long> ids);
}
