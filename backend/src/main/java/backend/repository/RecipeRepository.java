package backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

import backend.entity.Recipe;

public interface RecipeRepository extends JpaRepository<Recipe, Long> {

    Page<Recipe> findByAuthorId(Long authorId, Pageable pageable);

    long countByAuthorId(Long authorId);

    // Search by name: case-insensitive, the name only has to contain the text.
    Page<Recipe> findByNameContainingIgnoreCase(String name, Pageable pageable);

    Optional<Recipe> findByIdAndRemovedFalse(Long id);

    Page<Recipe> findByAuthorIdAndRemovedFalse(Long authorId, Pageable pageable);

    long countByAuthorIdAndRemovedFalse(Long authorId);

    boolean existsByIngredients_Ingredient_Id(Long ingredientId);
}