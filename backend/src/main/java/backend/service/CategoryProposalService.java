package backend.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import backend.dto.CategoryProposalResponse;
import backend.dto.CreateCategoryProposalRequest;
import backend.entity.CategoryProposal;
import backend.entity.CategoryProposalStatus;
import backend.entity.NotificationType;
import backend.entity.User;
import backend.repository.CategoryProposalRepository;
import backend.repository.IngredientCategoryRepository;
import backend.repository.UserRepository;

@Service
public class CategoryProposalService {

    private static final String ADMIN_ROLE = "ADMIN";

    private final CategoryProposalRepository proposalRepository;
    private final IngredientCategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    public CategoryProposalService(CategoryProposalRepository proposalRepository,
            IngredientCategoryRepository categoryRepository,
            UserRepository userRepository,
            NotificationService notificationService) {
        this.proposalRepository = proposalRepository;
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
    }

    /**
     * Stores a new proposal with the status PENDING and sends a notification
     * about it to every active administrator.
     */
    @Transactional
    public CategoryProposalResponse create(String username, CreateCategoryProposalRequest request) {
        User proposer = userRepository.findByUsername(username)
                .filter(User::isActive)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Korisnik nije pronađen"));

        // An administrator adds categories directly in the administrator part.
        if (isAdministrator(proposer)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Administrator kategorije dodaje direktno u administratorskom delu");
        }

        String proposedName = request.proposedName().trim();
        if (categoryRepository.existsByNameIgnoreCase(proposedName)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Kategorija sa tim nazivom već postoji");
        }

        CategoryProposal proposal = new CategoryProposal();
        proposal.setProposer(proposer);
        proposal.setElement(request.element().trim());
        proposal.setProposedName(proposedName);
        proposal.setExplanation(normalize(request.explanation()));
        proposal.setStatus(CategoryProposalStatus.PENDING);
        proposal.setCreatedAt(LocalDateTime.now());

        CategoryProposal saved = proposalRepository.save(proposal);
        notifyAdministrators(saved);

        return CategoryProposalResponse.from(saved);
    }

    /** Returns only the proposals of the given user, the newest first. */
    @Transactional(readOnly = true)
    public List<CategoryProposalResponse> getMyProposals(String username) {
        return proposalRepository.findByProposerUsernameOrderByCreatedAtDescIdDesc(username).stream()
                .map(CategoryProposalResponse::from)
                .toList();
    }

    private void notifyAdministrators(CategoryProposal proposal) {
        String message = "Korisnik " + proposal.getProposer().getUsername()
                + " je predložio novu kategoriju namirnica: „" + proposal.getProposedName() + "“.";

        userRepository.findAll().stream()
                .filter(User::isActive)
                .filter(CategoryProposalService::isAdministrator)
                .forEach(admin -> notificationService.send(admin, NotificationType.CATEGORY_PROPOSAL, message));
    }

    private static boolean isAdministrator(User user) {
        return user.getRole() != null && ADMIN_ROLE.equals(user.getRole().getName());
    }

    private static String normalize(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
