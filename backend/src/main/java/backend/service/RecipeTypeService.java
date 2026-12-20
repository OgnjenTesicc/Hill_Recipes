package backend.service;

import java.util.List;
import java.util.Set;

import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import backend.dto.PageResponse;
import backend.dto.RecipeTypeRequest;
import backend.dto.RecipeTypeResponse;
import backend.entity.RecipeType;
import backend.entity.RecipeTypeKind;
import backend.repository.RecipeTypeRepository;
import backend.util.PageParams;

@Service
public class RecipeTypeService {

    private static final Set<String> SORT_FIELDS = Set.of("name", "kind");

    private final RecipeTypeRepository recipeTypeRepository;

    public RecipeTypeService(RecipeTypeRepository recipeTypeRepository) {
        this.recipeTypeRepository = recipeTypeRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<RecipeTypeResponse> search(RecipeTypeKind kind, String query, int page, int size,
            String sort, String dir) {

        Pageable pageable = PageParams.of(page, size, sort, dir, SORT_FIELDS, "name");

        return PageResponse.of(
                recipeTypeRepository.findByKindAndNameContainingIgnoreCase(kind, query == null ? "" : query.trim(),
                        pageable)
                        .map(RecipeTypeResponse::from));
    }

    @Transactional(readOnly = true)
    public List<RecipeTypeResponse> listByKind(RecipeTypeKind kind) {
        return recipeTypeRepository.findByKindOrderByNameAsc(kind).stream()
                .map(RecipeTypeResponse::from)
                .toList();
    }

    @Transactional
    public RecipeTypeResponse create(RecipeTypeRequest request) {
        String name = request.name().trim();

        if (recipeTypeRepository.existsByKindAndNameIgnoreCase(request.kind(), name)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Tip recepta sa tim nazivom već postoji");
        }

        RecipeType type = new RecipeType();
        type.setKind(request.kind());
        type.setName(name);

        return RecipeTypeResponse.from(recipeTypeRepository.save(type));
    }

    @Transactional
    public RecipeTypeResponse update(Long id, RecipeTypeRequest request) {
        RecipeType type = find(id);
        String name = request.name().trim();

        if (recipeTypeRepository.existsByKindAndNameIgnoreCaseAndIdNot(type.getKind(), name, id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Tip recepta sa tim nazivom već postoji");
        }

        // The kind of an existing type does not change, only its name.
        type.setName(name);

        return RecipeTypeResponse.from(recipeTypeRepository.save(type));
    }

    @Transactional
    public void delete(Long id) {
        RecipeType type = find(id);

        if (recipeTypeRepository.countRecipesUsingType(id) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Tip recepta se koristi u receptima i ne može se obrisati");
        }

        recipeTypeRepository.delete(type);
    }

    private RecipeType find(Long id) {
        return recipeTypeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Tip recepta nije pronađen"));
    }
}
