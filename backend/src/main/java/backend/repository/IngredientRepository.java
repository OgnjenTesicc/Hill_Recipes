package backend.repository;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import backend.entity.Ingredient;

public interface IngredientRepository extends JpaRepository<Ingredient, Long> {

    @Query("select i from Ingredient i where lower(i.name) like lower(concat('%', :q, '%')) "
            + "or lower(i.category.name) like lower(concat('%', :q, '%'))")
    Page<Ingredient> search(@Param("q") String q, Pageable pageable);

    @Query("select i from Ingredient i order by i.name asc")
    List<Ingredient> findAllSorted();

    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);

    long countByCategoryId(Long categoryId);

    long countByAllergensId(Long allergenId);
}
