package backend.service;

import java.util.List;
import java.util.Set;

import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import backend.dto.AllergenRequest;
import backend.dto.AllergenResponse;
import backend.dto.PageResponse;
import backend.entity.Allergen;
import backend.repository.AllergenRepository;
import backend.repository.IngredientRepository;
import backend.util.PageParams;

@Service
public class AllergenService {

    private static final Set<String> SORT_FIELDS = Set.of("name", "description");

    private final AllergenRepository allergenRepository;
    private final IngredientRepository ingredientRepository;

    public AllergenService(AllergenRepository allergenRepository, IngredientRepository ingredientRepository) {
        this.allergenRepository = allergenRepository;
        this.ingredientRepository = ingredientRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<AllergenResponse> search(String query, int page, int size, String sort, String dir) {
        Pageable pageable = PageParams.of(page, size, sort, dir, SORT_FIELDS, "name");

        return PageResponse.of(
                allergenRepository.findByNameContainingIgnoreCase(query == null ? "" : query.trim(), pageable)
                        .map(AllergenResponse::from));
    }

    @Transactional(readOnly = true)
    public List<AllergenResponse> listAll() {
        return allergenRepository.findAllByOrderByNameAsc().stream()
                .map(AllergenResponse::from)
                .toList();
    }

    @Transactional
    public AllergenResponse create(AllergenRequest request) {
        String name = request.name().trim();

        if (allergenRepository.existsByNameIgnoreCase(name)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Alergen sa tim nazivom već postoji");
        }

        Allergen allergen = new Allergen();
        allergen.setName(name);
        allergen.setDescription(cleanDescription(request.description()));

        return AllergenResponse.from(allergenRepository.save(allergen));
    }

    @Transactional
    public AllergenResponse update(Long id, AllergenRequest request) {
        Allergen allergen = find(id);
        String name = request.name().trim();

        if (allergenRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Alergen sa tim nazivom već postoji");
        }

        allergen.setName(name);
        allergen.setDescription(cleanDescription(request.description()));

        return AllergenResponse.from(allergenRepository.save(allergen));
    }

    @Transactional
    public void delete(Long id) {
        Allergen allergen = find(id);

        long used = ingredientRepository.countByAllergensId(id);
        if (used > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Alergen je povezan sa namirnicama (" + used + ") i ne može da se obriše");
        }

        allergenRepository.delete(allergen);
    }

    private Allergen find(Long id) {
        return allergenRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Alergen nije pronađen"));
    }

    private String cleanDescription(String description) {
        if (description == null || description.isBlank()) {
            return null;
        }
        return description.trim();
    }
}
