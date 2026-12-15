package backend.service;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import backend.dto.IngredientRequest;
import backend.dto.IngredientResponse;
import backend.dto.PageResponse;
import backend.entity.Allergen;
import backend.entity.Ingredient;
import backend.entity.IngredientCategory;
import backend.entity.IngredientType;
import backend.repository.AllergenRepository;
import backend.repository.IngredientCategoryRepository;
import backend.repository.IngredientRepository;
import backend.repository.RecipeRepository;
import backend.util.PageParams;

@Service
public class IngredientService {

    private static final Set<String> SORT_FIELDS = Set.of("name", "category.name", "unit", "type");

    private final IngredientRepository ingredientRepository;
    private final IngredientCategoryRepository categoryRepository;
    private final AllergenRepository allergenRepository;
    private final RecipeRepository recipeRepository;

    public IngredientService(IngredientRepository ingredientRepository,
            IngredientCategoryRepository categoryRepository, AllergenRepository allergenRepository,
            RecipeRepository recipeRepository) {
        this.ingredientRepository = ingredientRepository;
        this.categoryRepository = categoryRepository;
        this.allergenRepository = allergenRepository;
        this.recipeRepository = recipeRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<IngredientResponse> search(String query, int page, int size, String sort, String dir) {
        Pageable pageable = PageParams.of(page, size, sort, dir, SORT_FIELDS, "name");

        return PageResponse.of(
                ingredientRepository.search(query == null ? "" : query.trim(), pageable)
                        .map(IngredientResponse::from));
    }

    @Transactional(readOnly = true)
    public List<IngredientResponse> listAll() {
        return ingredientRepository.findAllSorted().stream()
                .map(IngredientResponse::from)
                .toList();
    }

    @Transactional
    public IngredientResponse create(IngredientRequest request) {
        String name = request.name().trim();

        if (ingredientRepository.existsByNameIgnoreCase(name)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Namirnica sa tim nazivom već postoji");
        }

        Ingredient ingredient = new Ingredient();
        apply(ingredient, name, request);

        return IngredientResponse.from(ingredientRepository.save(ingredient));
    }

    @Transactional
    public IngredientResponse update(Long id, IngredientRequest request) {
        Ingredient ingredient = find(id);
        String name = request.name().trim();

        if (ingredientRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Namirnica sa tim nazivom već postoji");
        }

        apply(ingredient, name, request);

        return IngredientResponse.from(ingredientRepository.save(ingredient));
    }

    @Transactional
    public void delete(Long id) {
        Ingredient ingredient = find(id);

        if (recipeRepository.existsByIngredients_Ingredient_Id(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Namirnica se koristi u receptima i ne može se obrisati");
        }

        // The check for the inventory and the shopping lists is added with those cards.
        ingredientRepository.delete(ingredient);
    }

    private void apply(Ingredient ingredient, String name, IngredientRequest request) {
        IngredientCategory category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Izabrana kategorija ne postoji"));

        Set<Allergen> allergens = new HashSet<>();
        if (request.allergenIds() != null && !request.allergenIds().isEmpty()) {
            allergens.addAll(allergenRepository.findAllById(request.allergenIds()));

            if (allergens.size() != request.allergenIds().size()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Izabrani alergen ne postoji");
            }
        }

        ingredient.setName(name);
        ingredient.setCategory(category);
        ingredient.setUnit(request.unit().trim());
        ingredient.setType(request.type());
        // The colour is only used to mark branded ingredients.
        ingredient.setTextColor(request.type() == IngredientType.BRANDED && request.textColor() != null
                && !request.textColor().isBlank() ? request.textColor() : null);
        ingredient.setAllergens(allergens);
    }

    private Ingredient find(Long id) {
        return ingredientRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Namirnica nije pronađena"));
    }
}
