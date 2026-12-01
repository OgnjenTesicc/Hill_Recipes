package backend.service;

import java.util.List;
import java.util.Set;

import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import backend.dto.CategoryRequest;
import backend.dto.CategoryResponse;
import backend.dto.PageResponse;
import backend.entity.IngredientCategory;
import backend.repository.IngredientCategoryRepository;
import backend.repository.IngredientRepository;
import backend.util.PageParams;

@Service
public class IngredientCategoryService {

    private static final Set<String> SORT_FIELDS = Set.of("name");

    private final IngredientCategoryRepository categoryRepository;
    private final IngredientRepository ingredientRepository;

    public IngredientCategoryService(IngredientCategoryRepository categoryRepository,
            IngredientRepository ingredientRepository) {
        this.categoryRepository = categoryRepository;
        this.ingredientRepository = ingredientRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<CategoryResponse> search(String query, int page, int size, String sort, String dir) {
        Pageable pageable = PageParams.of(page, size, sort, dir, SORT_FIELDS, "name");

        return PageResponse.of(
                categoryRepository.findByNameContainingIgnoreCase(query == null ? "" : query.trim(), pageable)
                        .map(CategoryResponse::from));
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> listAll() {
        return categoryRepository.findAllByOrderByNameAsc().stream()
                .map(CategoryResponse::from)
                .toList();
    }

    @Transactional
    public CategoryResponse create(CategoryRequest request) {
        String name = request.name().trim();

        if (categoryRepository.existsByNameIgnoreCase(name)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Kategorija sa tim nazivom već postoji");
        }

        IngredientCategory category = new IngredientCategory();
        category.setName(name);

        return CategoryResponse.from(categoryRepository.save(category));
    }

    @Transactional
    public CategoryResponse update(Long id, CategoryRequest request) {
        IngredientCategory category = find(id);
        String name = request.name().trim();

        if (categoryRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Kategorija sa tim nazivom već postoji");
        }

        category.setName(name);

        return CategoryResponse.from(categoryRepository.save(category));
    }

    @Transactional
    public void delete(Long id) {
        IngredientCategory category = find(id);

        long used = ingredientRepository.countByCategoryId(id);
        if (used > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Kategorija se koristi u namirnicama (" + used + ") i ne može da se obriše");
        }

        categoryRepository.delete(category);
    }

    private IngredientCategory find(Long id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Kategorija nije pronađena"));
    }
}
