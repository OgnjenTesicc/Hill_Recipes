package backend.repository;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import backend.entity.RecipeType;
import backend.entity.RecipeTypeKind;

public interface RecipeTypeRepository extends JpaRepository<RecipeType, Long> {

    Page<RecipeType> findByKindAndNameContainingIgnoreCase(RecipeTypeKind kind, String name, Pageable pageable);

    List<RecipeType> findByKindOrderByNameAsc(RecipeTypeKind kind);

    boolean existsByKindAndNameIgnoreCase(RecipeTypeKind kind, String name);

    boolean existsByKindAndNameIgnoreCaseAndIdNot(RecipeTypeKind kind, String name, Long id);
}
