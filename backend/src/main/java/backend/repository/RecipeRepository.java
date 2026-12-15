package backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

import backend.entity.Recipe;

public interface RecipeRepository extends JpaRepository<Recipe, Long> {

    Page<Recipe> findByAuthorId(Long authorId, Pageable pageable);

    long countByAuthorId(Long authorId);

    // Search: the name only has to contain the text (any letter case), and the
    // preparation time (in minutes) has to be between the two limits, including them.
    Page<Recipe> findByRemovedFalseAndNameContainingIgnoreCaseAndPreparationTimeBetween(
            String name, int minTime, int maxTime, Pageable pageable);

    Optional<Recipe> findByIdAndRemovedFalse(Long id);

    Page<Recipe> findByAuthorIdAndRemovedFalse(Long authorId, Pageable pageable);

    long countByAuthorIdAndRemovedFalse(Long authorId);

    boolean existsByIngredients_Ingredient_Id(Long ingredientId);
}