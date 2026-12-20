package backend.repository;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import backend.entity.RecipeType;
import backend.entity.RecipeTypeKind;

public interface RecipeTypeRepository extends JpaRepository<RecipeType, Long> {

    Page<RecipeType> findByKindAndNameContainingIgnoreCase(RecipeTypeKind kind, String name, Pageable pageable);

    List<RecipeType> findByKindOrderByNameAsc(RecipeTypeKind kind);

    boolean existsByKindAndNameIgnoreCase(RecipeTypeKind kind, String name);

    boolean existsByKindAndNameIgnoreCaseAndIdNot(RecipeTypeKind kind, String name, Long id);

    // Also counts the removed recipes, because they can be restored and still need their type.
    @Query("select count(r) from Recipe r where r.mealType.id = :typeId or r.dishType.id = :typeId "
            + "or r.dietType.id = :typeId")
    long countRecipesUsingType(@Param("typeId") Long typeId);
}
