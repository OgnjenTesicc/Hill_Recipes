package backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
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

import backend.dto.CategoryProposalResponse;
import backend.dto.CreateCategoryProposalRequest;
import backend.entity.CategoryProposal;
import backend.entity.CategoryProposalStatus;
import backend.entity.NotificationType;
import backend.entity.Role;
import backend.entity.User;
import backend.repository.CategoryProposalRepository;
import backend.repository.IngredientCategoryRepository;
import backend.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
public class CategoryProposalServiceTest {

    @Mock
    private CategoryProposalRepository proposalRepository;

    @Mock
    private IngredientCategoryRepository categoryRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private NotificationService notificationService;

    @InjectMocks
    private CategoryProposalService proposalService;

    private static User user(String username, String roleName, boolean active) {
        Role role = new Role();
        role.setName(roleName);

        User user = new User();
        user.setUsername(username);
        user.setRole(role);
        user.setActive(active);
        return user;
    }

    private static CreateCategoryProposalRequest request(String element, String name, String explanation) {
        return new CreateCategoryProposalRequest(element, name, explanation);
    }

    @Test
    public void createStoresPendingProposalAndTrimsText() {
        User marko = user("marko", "USER", true);
        when(userRepository.findByUsername("marko")).thenReturn(Optional.of(marko));
        when(categoryRepository.existsByNameIgnoreCase("Žitarice")).thenReturn(false);
        when(userRepository.findAll()).thenReturn(List.of(marko));
        when(proposalRepository.save(any(CategoryProposal.class))).thenAnswer(call -> call.getArgument(0));

        CategoryProposalResponse result = proposalService.create("marko",
                request("  Kinoa ", " Žitarice  ", "   "));

        ArgumentCaptor<CategoryProposal> captor = ArgumentCaptor.forClass(CategoryProposal.class);
        verify(proposalRepository).save(captor.capture());
        CategoryProposal saved = captor.getValue();

        assertEquals(marko, saved.getProposer());
        assertEquals("Kinoa", saved.getElement());
        assertEquals("Žitarice", saved.getProposedName());
        assertNull(saved.getExplanation());
        assertEquals(CategoryProposalStatus.PENDING, saved.getStatus());
        assertEquals(CategoryProposalStatus.PENDING, result.status());
        assertEquals("Žitarice", result.proposedName());
    }

    @Test
    public void createKeepsExplanationWhenGiven() {
        User marko = user("marko", "USER", true);
        when(userRepository.findByUsername("marko")).thenReturn(Optional.of(marko));
        when(categoryRepository.existsByNameIgnoreCase("Žitarice")).thenReturn(false);
        when(userRepository.findAll()).thenReturn(List.of(marko));
        when(proposalRepository.save(any(CategoryProposal.class))).thenAnswer(call -> call.getArgument(0));

        CategoryProposalResponse result = proposalService.create("marko",
                request("Kinoa", "Žitarice", " Nije to ni povrće ni voće. "));

        assertEquals("Nije to ni povrće ni voće.", result.explanation());
    }

    @Test
    public void createNotifiesEveryActiveAdministratorOnly() {
        User marko = user("marko", "USER", true);
        User admin = user("admin", "ADMIN", true);
        User secondAdmin = user("admin2", "ADMIN", true);
        User inactiveAdmin = user("admin3", "ADMIN", false);
        when(userRepository.findByUsername("marko")).thenReturn(Optional.of(marko));
        when(categoryRepository.existsByNameIgnoreCase("Žitarice")).thenReturn(false);
        when(userRepository.findAll()).thenReturn(List.of(marko, admin, secondAdmin, inactiveAdmin));
        when(proposalRepository.save(any(CategoryProposal.class))).thenAnswer(call -> {
            CategoryProposal saved = call.getArgument(0);
            saved.setId(9L);
            return saved;
        });

        proposalService.create("marko", request("Kinoa", "Žitarice", null));

        ArgumentCaptor<String> message = ArgumentCaptor.forClass(String.class);
        verify(notificationService).send(eq(admin), eq(NotificationType.CATEGORY_PROPOSAL), message.capture(),
                eq(9L));
        verify(notificationService).send(eq(secondAdmin), eq(NotificationType.CATEGORY_PROPOSAL), any(String.class),
                eq(9L));
        verify(notificationService, times(2)).send(any(User.class), any(NotificationType.class), any(String.class), any());
        assertEquals("Korisnik marko je predložio novu kategoriju namirnica: „Žitarice“.", message.getValue());
    }

    @Test
    public void createRejectsNameOfExistingCategory() {
        User marko = user("marko", "USER", true);
        when(userRepository.findByUsername("marko")).thenReturn(Optional.of(marko));
        when(categoryRepository.existsByNameIgnoreCase("Mlečni proizvodi")).thenReturn(true);

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> proposalService.create("marko", request("Sir", "Mlečni proizvodi", null)));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(proposalRepository, never()).save(any(CategoryProposal.class));
        verify(notificationService, never()).send(any(User.class), any(NotificationType.class), any(String.class), any());
    }

    @Test
    public void createRejectsProposalOfAdministrator() {
        User admin = user("admin", "ADMIN", true);
        when(userRepository.findByUsername("admin")).thenReturn(Optional.of(admin));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> proposalService.create("admin", request("Kinoa", "Žitarice", null)));

        assertEquals(HttpStatus.FORBIDDEN, exception.getStatusCode());
        verify(proposalRepository, never()).save(any(CategoryProposal.class));
        verify(notificationService, never()).send(any(User.class), any(NotificationType.class), any(String.class), any());
    }

    @Test
    public void createRejectsUnknownUser() {
        when(userRepository.findByUsername("nepoznat")).thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> proposalService.create("nepoznat", request("Kinoa", "Žitarice", null)));

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
        verify(proposalRepository, never()).save(any(CategoryProposal.class));
    }

    @Test
    public void getMyProposalsReturnsOnlyProposalsOfThatUser() {
        CategoryProposal proposal = new CategoryProposal();
        proposal.setId(5L);
        proposal.setElement("Kinoa");
        proposal.setProposedName("Žitarice");
        proposal.setStatus(CategoryProposalStatus.PENDING);
        proposal.setCreatedAt(LocalDateTime.of(2026, 12, 15, 10, 0));
        when(proposalRepository.findByProposerUsernameOrderByCreatedAtDescIdDesc("marko"))
                .thenReturn(List.of(proposal));

        List<CategoryProposalResponse> result = proposalService.getMyProposals("marko");

        assertEquals(1, result.size());
        assertEquals(5L, result.get(0).id());
        assertEquals("Žitarice", result.get(0).proposedName());
    }
}
