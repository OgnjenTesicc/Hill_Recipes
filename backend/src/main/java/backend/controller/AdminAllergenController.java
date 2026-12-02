package backend.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import backend.dto.AllergenRequest;
import backend.dto.AllergenResponse;
import backend.dto.PageResponse;
import backend.service.AllergenService;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/admin/allergens")
public class AdminAllergenController {

    private final AllergenService allergenService;

    public AdminAllergenController(AllergenService allergenService) {
        this.allergenService = allergenService;
    }

    @GetMapping
    public ResponseEntity<PageResponse<AllergenResponse>> search(
            @RequestParam(name = "q", defaultValue = "") String query,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size,
            @RequestParam(name = "sort", defaultValue = "name") String sort,
            @RequestParam(name = "dir", defaultValue = "asc") String dir) {

        return ResponseEntity.ok(allergenService.search(query, page, size, sort, dir));
    }

    @PostMapping
    public ResponseEntity<AllergenResponse> create(@Valid @RequestBody AllergenRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(allergenService.create(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<AllergenResponse> update(@PathVariable("id") Long id,
            @Valid @RequestBody AllergenRequest request) {
        return ResponseEntity.ok(allergenService.update(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable("id") Long id) {
        allergenService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
