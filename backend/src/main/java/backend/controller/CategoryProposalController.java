package backend.controller;

import java.security.Principal;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import backend.dto.CategoryProposalResponse;
import backend.dto.CreateCategoryProposalRequest;
import backend.service.CategoryProposalService;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/category-proposals")
public class CategoryProposalController {

    private final CategoryProposalService proposalService;

    public CategoryProposalController(CategoryProposalService proposalService) {
        this.proposalService = proposalService;
    }

    @PostMapping
    public ResponseEntity<CategoryProposalResponse> create(
            Principal principal,
            @Valid @RequestBody CreateCategoryProposalRequest request) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(proposalService.create(principal.getName(), request));
    }

    @GetMapping("/my")
    public List<CategoryProposalResponse> getMyProposals(Principal principal) {
        return proposalService.getMyProposals(principal.getName());
    }
}
