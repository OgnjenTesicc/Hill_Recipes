package backend.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import backend.dto.AdminCategoryProposalResponse;
import backend.dto.CategoryRequest;
import backend.entity.CategoryProposal;
import backend.entity.CategoryProposalStatus;
import backend.entity.IngredientCategory;
import backend.entity.NotificationType;
import backend.repository.CategoryProposalRepository;
import backend.repository.IngredientCategoryRepository;

/** Processing of the proposals of new ingredient categories by the administrator. */
@Service
public class AdminCategoryProposalService {

    private final CategoryProposalRepository proposalRepository;
    private final IngredientCategoryRepository categoryRepository;
    private final IngredientCategoryService categoryService;
    private final NotificationService notificationService;

    public AdminCategoryProposalService(CategoryProposalRepository proposalRepository,
            IngredientCategoryRepository categoryRepository,
            IngredientCategoryService categoryService,
            NotificationService notificationService) {
        this.proposalRepository = proposalRepository;
        this.categoryRepository = categoryRepository;
        this.categoryService = categoryService;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public List<AdminCategoryProposalResponse> getPending() {
        return proposalRepository.findByStatusOrderByCreatedAtDescIdDesc(CategoryProposalStatus.PENDING).stream()
                .map(AdminCategoryProposalResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AdminCategoryProposalResponse> getProcessed() {
        return proposalRepository.findByStatusNotOrderByDecidedAtDescIdDesc(CategoryProposalStatus.PENDING).stream()
                .map(AdminCategoryProposalResponse::from)
                .toList();
    }

    /** Adds the proposed category to the list of categories and notifies the user. */
    @Transactional
    public AdminCategoryProposalResponse accept(Long id) {
        CategoryProposal proposal = findPending(id);

        categoryService.create(new CategoryRequest(proposal.getProposedName()));

        decide(proposal, CategoryProposalStatus.APPROVED, null, null);
        notifyProposer(proposal, "Vaš predlog nove kategorije „" + proposal.getProposedName() + "“ je prihvaćen.");
        return AdminCategoryProposalResponse.from(proposal);
    }

    @Transactional
    public AdminCategoryProposalResponse reject(Long id, String reason) {
        CategoryProposal proposal = findPending(id);
        String trimmed = reason.trim();

        decide(proposal, CategoryProposalStatus.REJECTED, trimmed, null);
        notifyProposer(proposal, "Vaš predlog nove kategorije „" + proposal.getProposedName()
                + "“ je odbijen. Razlog: " + trimmed);
        return AdminCategoryProposalResponse.from(proposal);
    }

    /** Suggests an existing category instead of the proposed new one. */
    @Transactional
    public AdminCategoryProposalResponse suggestCategory(Long id, Long categoryId, String note) {
        CategoryProposal proposal = findPending(id);
        IngredientCategory category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Kategorija nije pronađena"));
        String trimmedNote = note == null || note.isBlank() ? null : note.trim();

        decide(proposal, CategoryProposalStatus.REJECTED, trimmedNote, category);
        notifyProposer(proposal, "Umesto nove kategorije „" + proposal.getProposedName()
                + "“ administrator vam predlaže postojeću kategoriju „" + category.getName() + "“."
                + (trimmedNote == null ? "" : " Napomena: " + trimmedNote));
        return AdminCategoryProposalResponse.from(proposal);
    }

    private CategoryProposal findPending(Long id) {
        CategoryProposal proposal = proposalRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Predlog nije pronađen"));
        if (proposal.getStatus() != CategoryProposalStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Predlog je već obrađen");
        }
        return proposal;
    }

    private void decide(CategoryProposal proposal, CategoryProposalStatus status, String note,
            IngredientCategory suggested) {
        proposal.setStatus(status);
        proposal.setDecisionNote(note);
        proposal.setSuggestedCategory(suggested);
        proposal.setDecidedAt(LocalDateTime.now());
        proposalRepository.save(proposal);
    }

    private void notifyProposer(CategoryProposal proposal, String message) {
        notificationService.send(proposal.getProposer(), NotificationType.CATEGORY_PROPOSAL, message, proposal.getId());
    }
}
