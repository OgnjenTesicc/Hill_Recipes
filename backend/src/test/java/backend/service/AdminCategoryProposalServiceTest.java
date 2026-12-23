package backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import backend.dto.AdminCategoryProposalResponse;
import backend.dto.CategoryRequest;
import backend.entity.CategoryProposal;
import backend.entity.CategoryProposalStatus;
import backend.entity.IngredientCategory;
import backend.entity.NotificationType;
import backend.entity.User;
import backend.repository.CategoryProposalRepository;
import backend.repository.IngredientCategoryRepository;

@ExtendWith(MockitoExtension.class)
public class AdminCategoryProposalServiceTest {

    @Mock
    private CategoryProposalRepository proposalRepository;

    @Mock
    private IngredientCategoryRepository categoryRepository;

    @Mock
    private IngredientCategoryService categoryService;

    @Mock
    private NotificationService notificationService;

    @InjectMocks
    private AdminCategoryProposalService service;

    private static CategoryProposal proposal(Long id, CategoryProposalStatus status) {
        User marko = new User();
        marko.setUsername("marko");

        CategoryProposal proposal = new CategoryProposal(marko, "Tofu", "Biljni proteini", "Za veganska jela");
        proposal.setId(id);
        proposal.setStatus(status);
        return proposal;
    }

    private static IngredientCategory legumes() {
        IngredientCategory legumes = new IngredientCategory();
        legumes.setId(7L);
        legumes.setName("Mahunarke");
        return legumes;
    }

    @Test
    public void acceptAddsCategoryAndNotifiesUser() {
        CategoryProposal proposal = proposal(1L, CategoryProposalStatus.PENDING);
        when(proposalRepository.findById(1L)).thenReturn(Optional.of(proposal));

        AdminCategoryProposalResponse result = service.accept(1L);

        ArgumentCaptor<CategoryRequest> request = ArgumentCaptor.forClass(CategoryRequest.class);
        verify(categoryService).create(request.capture());
        assertEquals("Biljni proteini", request.getValue().name());
        assertEquals(CategoryProposalStatus.APPROVED, result.status());
        assertNotNull(result.decidedAt());
        verify(notificationService).send(eq(proposal.getProposer()), eq(NotificationType.CATEGORY_PROPOSAL),
                eq("Vaš predlog nove kategorije „Biljni proteini“ je prihvaćen."), eq(proposal.getId()));
    }

    @Test
    public void acceptDoesNotChangeProposalWhenCategoryAlreadyExists() {
        CategoryProposal proposal = proposal(1L, CategoryProposalStatus.PENDING);
        when(proposalRepository.findById(1L)).thenReturn(Optional.of(proposal));
        doThrow(new ResponseStatusException(HttpStatus.CONFLICT, "Kategorija sa tim nazivom već postoji"))
                .when(categoryService).create(any(CategoryRequest.class));

        ResponseStatusException error = assertThrows(ResponseStatusException.class, () -> service.accept(1L));

        assertEquals(HttpStatus.CONFLICT, error.getStatusCode());
        assertEquals(CategoryProposalStatus.PENDING, proposal.getStatus());
        verify(proposalRepository, never()).save(any());
        verify(notificationService, never()).send(any(User.class), any(), any(), any());
    }

    @Test
    public void rejectStoresReasonAndNotifiesUser() {
        CategoryProposal proposal = proposal(2L, CategoryProposalStatus.PENDING);
        when(proposalRepository.findById(2L)).thenReturn(Optional.of(proposal));

        AdminCategoryProposalResponse result = service.reject(2L, "  Već postoji slična kategorija  ");

        assertEquals(CategoryProposalStatus.REJECTED, result.status());
        assertEquals("Već postoji slična kategorija", result.decisionNote());
        verify(categoryService, never()).create(any());
        verify(notificationService).send(eq(proposal.getProposer()), eq(NotificationType.CATEGORY_PROPOSAL),
                eq("Vaš predlog nove kategorije „Biljni proteini“ je odbijen. Razlog: Već postoji slična kategorija"), eq(proposal.getId()));
    }

    @Test
    public void suggestCategoryStoresSuggestionAndNotifiesUser() {
        CategoryProposal proposal = proposal(3L, CategoryProposalStatus.PENDING);
        when(proposalRepository.findById(3L)).thenReturn(Optional.of(proposal));
        when(categoryRepository.findById(7L)).thenReturn(Optional.of(legumes()));

        AdminCategoryProposalResponse result = service.suggestCategory(3L, 7L, " Tofu ide u mahunarke ");

        assertEquals(CategoryProposalStatus.REJECTED, result.status());
        assertEquals(7L, result.suggestedCategoryId());
        assertEquals("Mahunarke", result.suggestedCategoryName());
        assertEquals("Tofu ide u mahunarke", result.decisionNote());
        verify(notificationService).send(eq(proposal.getProposer()), eq(NotificationType.CATEGORY_PROPOSAL),
                eq("Umesto nove kategorije „Biljni proteini“ administrator vam predlaže postojeću kategoriju „Mahunarke“."
                        + " Napomena: Tofu ide u mahunarke"), eq(proposal.getId()));
    }

    @Test
    public void suggestCategoryWithoutNoteHasNoNoteInMessage() {
        CategoryProposal proposal = proposal(3L, CategoryProposalStatus.PENDING);
        when(proposalRepository.findById(3L)).thenReturn(Optional.of(proposal));
        when(categoryRepository.findById(7L)).thenReturn(Optional.of(legumes()));

        AdminCategoryProposalResponse result = service.suggestCategory(3L, 7L, "  ");

        assertNull(result.decisionNote());
        verify(notificationService).send(eq(proposal.getProposer()), eq(NotificationType.CATEGORY_PROPOSAL),
                eq("Umesto nove kategorije „Biljni proteini“ administrator vam predlaže postojeću kategoriju „Mahunarke“."), eq(proposal.getId()));
    }

    @Test
    public void suggestCategoryRefusesUnknownCategory() {
        CategoryProposal proposal = proposal(3L, CategoryProposalStatus.PENDING);
        when(proposalRepository.findById(3L)).thenReturn(Optional.of(proposal));
        when(categoryRepository.findById(99L)).thenReturn(Optional.empty());

        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> service.suggestCategory(3L, 99L, null));

        assertEquals(HttpStatus.NOT_FOUND, error.getStatusCode());
        assertEquals(CategoryProposalStatus.PENDING, proposal.getStatus());
        verify(notificationService, never()).send(any(User.class), any(), any(), any());
    }

    @Test
    public void processedProposalCannotBeProcessedAgain() {
        CategoryProposal proposal = proposal(4L, CategoryProposalStatus.REJECTED);
        when(proposalRepository.findById(4L)).thenReturn(Optional.of(proposal));

        assertEquals(HttpStatus.CONFLICT,
                assertThrows(ResponseStatusException.class, () -> service.accept(4L)).getStatusCode());
        assertEquals(HttpStatus.CONFLICT,
                assertThrows(ResponseStatusException.class, () -> service.reject(4L, "Razlog")).getStatusCode());
        assertEquals(HttpStatus.CONFLICT,
                assertThrows(ResponseStatusException.class, () -> service.suggestCategory(4L, 1L, null))
                        .getStatusCode());
        verify(categoryService, never()).create(any());
        verify(notificationService, never()).send(any(User.class), any(), any(), any());
    }

    @Test
    public void unknownProposalGivesNotFound() {
        when(proposalRepository.findById(5L)).thenReturn(Optional.empty());

        ResponseStatusException error = assertThrows(ResponseStatusException.class, () -> service.accept(5L));

        assertEquals(HttpStatus.NOT_FOUND, error.getStatusCode());
    }

    @Test
    public void listsSplitPendingAndProcessedProposals() {
        when(proposalRepository.findByStatusOrderByCreatedAtDescIdDesc(CategoryProposalStatus.PENDING))
                .thenReturn(List.of(proposal(1L, CategoryProposalStatus.PENDING)));
        when(proposalRepository.findByStatusNotOrderByDecidedAtDescIdDesc(CategoryProposalStatus.PENDING))
                .thenReturn(List.of(proposal(2L, CategoryProposalStatus.APPROVED)));

        assertEquals(1L, service.getPending().get(0).id());
        assertEquals(CategoryProposalStatus.APPROVED, service.getProcessed().get(0).status());
    }
}
