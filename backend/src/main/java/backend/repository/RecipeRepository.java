package backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import backend.entity.Recipe;

public interface RecipeRepository extends JpaRepository<Recipe, Long> {

    Page<Recipe> findByAuthorId(Long authorId, Pageable pageable);

    long countByAuthorId(Long authorId);
}