package backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import backend.entity.Recipe;

public interface RecipeRepository extends JpaRepository<Recipe, Long> {

}