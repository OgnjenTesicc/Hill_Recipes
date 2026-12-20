package backend.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import backend.dto.AdminCategoryProposalResponse;
import backend.dto.RejectCategoryProposalRequest;
import backend.dto.SuggestCategoryRequest;
import backend.service.AdminCategoryProposalService;
import jakarta.validation.Valid;

/** Only administrators can use these endpoints (see SecurityConfig, /api/admin/**). */
@RestController
@RequestMapping("/api/admin/category-proposals")
public class AdminCategoryProposalController {

    private final AdminCategoryProposalService proposalService;

    public AdminCategoryProposalController(AdminCategoryProposalService proposalService) {
        this.proposalService = proposalService;
    }

    @GetMapping("/pending")
    public List<AdminCategoryProposalResponse> getPending() {
        return proposalService.getPending();
    }

    @GetMapping("/processed")
    public List<AdminCategoryProposalResponse> getProcessed() {
        return proposalService.getProcessed();
    }

    @PutMapping("/{id}/accept")
    public AdminCategoryProposalResponse accept(@PathVariable("id") Long id) {
        return proposalService.accept(id);
    }

    @PutMapping("/{id}/reject")
    public AdminCategoryProposalResponse reject(@PathVariable("id") Long id,
            @Valid @RequestBody RejectCategoryProposalRequest request) {
        return proposalService.reject(id, request.reason());
    }

    @PutMapping("/{id}/suggest")
    public AdminCategoryProposalResponse suggest(@PathVariable("id") Long id,
            @Valid @RequestBody SuggestCategoryRequest request) {
        return proposalService.suggestCategory(id, request.categoryId(), request.note());
    }
}
