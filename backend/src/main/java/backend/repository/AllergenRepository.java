package backend.repository;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import backend.entity.Allergen;

public interface AllergenRepository extends JpaRepository<Allergen, Long> {

    Page<Allergen> findByNameContainingIgnoreCase(String name, Pageable pageable);

    List<Allergen> findAllByOrderByNameAsc();

    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);
}
