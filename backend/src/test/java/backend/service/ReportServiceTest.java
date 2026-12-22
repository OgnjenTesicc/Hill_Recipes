package backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.verifyNoMoreInteractions;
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

import backend.dto.CreateReportRequest;
import backend.dto.ReportResponse;
import backend.entity.NotificationType;
import backend.entity.Report;
import backend.entity.ReportContentType;
import backend.entity.ReportStatus;
import backend.entity.Role;
import backend.entity.User;
import backend.repository.ReportRepository;
import backend.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
public class ReportServiceTest {

    @Mock
    private ReportRepository reportRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private NotificationService notificationService;

    @InjectMocks
    private ReportService reportService;

    private static User activeUser() {
        User user = new User();
        user.setUsername("marko");
        user.setActive(true);
        return user;
    }

    private static CreateReportRequest request(String reason, String description) {
        CreateReportRequest request = new CreateReportRequest();
        request.setContentType(ReportContentType.COMMENT);
        request.setContentId(42L);
        request.setReason(reason);
        request.setDescription(description);
        return request;
    }

    private void saveReturnsSameReport() {
        when(reportRepository.save(any(Report.class))).thenAnswer(call -> {
            Report report = call.getArgument(0);
            report.setId(7L);
            return report;
        });
    }

    @Test
    public void createReportStoresReasonReporterDateAndStatusNew() {
        User user = activeUser();
        when(userRepository.findByUsername("marko")).thenReturn(Optional.of(user));
        saveReturnsSameReport();

        ReportResponse response = reportService.createReport("marko", request("Spam", "Ponavlja se"));

        ArgumentCaptor<Report> captor = ArgumentCaptor.forClass(Report.class);
        verify(reportRepository).save(captor.capture());
        Report saved = captor.getValue();
        assertEquals(user, saved.getReporter());
        assertEquals(ReportContentType.COMMENT, saved.getContentType());
        assertEquals(42L, saved.getContentId());
        assertEquals("Spam", saved.getReason());
        assertEquals("Ponavlja se", saved.getDescription());
        assertEquals(ReportStatus.NEW, saved.getStatus());
        assertNotNull(saved.getCreatedAt());

        assertEquals(7L, response.id());
        assertEquals(ReportStatus.NEW, response.status());
        assertEquals("Spam", response.reason());
    }

    @Test
    public void createReportTrimsReasonAndDropsBlankDescription() {
        when(userRepository.findByUsername("marko")).thenReturn(Optional.of(activeUser()));
        saveReturnsSameReport();

        ReportResponse response = reportService.createReport("marko", request("  Uvreda  ", "   "));

        assertEquals("Uvreda", response.reason());
        assertNull(response.description());
    }

    @Test
    public void createReportFailsForUnknownUser() {
        when(userRepository.findByUsername("nepoznat")).thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> reportService.createReport("nepoznat", request("Spam", null)));

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
        verify(reportRepository, never()).save(any(Report.class));
    }

    @Test
    public void createReportFailsForInactiveUser() {
        User user = activeUser();
        user.setActive(false);
        when(userRepository.findByUsername("marko")).thenReturn(Optional.of(user));

        assertThrows(ResponseStatusException.class,
                () -> reportService.createReport("marko", request("Spam", null)));

        verify(reportRepository, never()).save(any(Report.class));
        verifyNoInteractions(notificationService);
    }

    private static User userWithRole(String username, String roleName, boolean active) {
        Role role = new Role();
        role.setName(roleName);

        User user = new User();
        user.setUsername(username);
        user.setRole(role);
        user.setActive(active);
        return user;
    }

    private static CreateReportRequest recipeRequest() {
        CreateReportRequest request = request("Spam", null);
        request.setContentType(ReportContentType.RECIPE);
        return request;
    }

    @Test
    public void createReportNotifiesEveryActiveAdministratorOnly() {
        User marko = userWithRole("marko", "USER", true);
        User ana = userWithRole("ana", "USER", true);
        User admin = userWithRole("admin", "ADMIN", true);
        User secondAdmin = userWithRole("admin2", "ADMIN", true);
        User inactiveAdmin = userWithRole("admin3", "ADMIN", false);
        when(userRepository.findByUsername("marko")).thenReturn(Optional.of(marko));
        when(userRepository.findAll()).thenReturn(List.of(marko, ana, admin, secondAdmin, inactiveAdmin));
        saveReturnsSameReport();

        reportService.createReport("marko", recipeRequest());

        String message = "Korisnik marko je prijavio recept.";
        verify(notificationService).send(admin, NotificationType.REPORT, message, 7L);
        verify(notificationService).send(secondAdmin, NotificationType.REPORT, message, 7L);
        verifyNoMoreInteractions(notificationService);
    }

    @Test
    public void createReportSucceedsWhenANotificationFails() {
        User marko = userWithRole("marko", "USER", true);
        User admin = userWithRole("admin", "ADMIN", true);
        User secondAdmin = userWithRole("admin2", "ADMIN", true);
        when(userRepository.findByUsername("marko")).thenReturn(Optional.of(marko));
        when(userRepository.findAll()).thenReturn(List.of(marko, admin, secondAdmin));
        saveReturnsSameReport();
        when(notificationService.send(eq(admin), any(NotificationType.class), any(String.class), eq(7L)))
                .thenThrow(new IllegalStateException("Notification failed"));

        ReportResponse response = reportService.createReport("marko", recipeRequest());

        assertEquals(7L, response.id());
        assertEquals(ReportStatus.NEW, response.status());
        verify(notificationService).send(eq(secondAdmin), eq(NotificationType.REPORT), any(String.class), eq(7L));
    }

    @Test
    public void createReportSucceedsWhenAdministratorsCannotBeLoaded() {
        when(userRepository.findByUsername("marko")).thenReturn(Optional.of(activeUser()));
        when(userRepository.findAll()).thenThrow(new IllegalStateException("Users not available"));
        saveReturnsSameReport();

        ReportResponse response = reportService.createReport("marko", recipeRequest());

        assertEquals(7L, response.id());
        verifyNoInteractions(notificationService);
    }

    private static Report storedReport(Long id, String ownerUsername, ReportStatus status) {
        User owner = new User();
        owner.setUsername(ownerUsername);
        Report report = new Report();
        report.setId(id);
        report.setReporter(owner);
        report.setContentType(ReportContentType.RECIPE);
        report.setContentId(5L);
        report.setReason("Spam");
        report.setStatus(status);
        report.setCreatedAt(LocalDateTime.of(2026, 12, 1, 10, 0));
        return report;
    }

    @Test
    public void getMyReportsReturnsReportsOfThatUser() {
        when(reportRepository.findByReporterUsernameOrderByCreatedAtDesc("marko"))
                .thenReturn(List.of(
                        storedReport(2L, "marko", ReportStatus.NEW),
                        storedReport(1L, "marko", ReportStatus.ACCEPTED)));

        List<ReportResponse> reports = reportService.getMyReports("marko");

        assertEquals(2, reports.size());
        assertEquals(2L, reports.get(0).id());
        assertEquals(ReportStatus.ACCEPTED, reports.get(1).status());
    }

    @Test
    public void getMyReportsReturnsEmptyListWhenThereAreNone() {
        when(reportRepository.findByReporterUsernameOrderByCreatedAtDesc("ana")).thenReturn(List.of());

        assertEquals(0, reportService.getMyReports("ana").size());
    }

    @Test
    public void withdrawReportSetsStatusWithdrawnWhileReportIsNew() {
        Report report = storedReport(3L, "marko", ReportStatus.NEW);
        when(reportRepository.findById(3L)).thenReturn(Optional.of(report));
        when(reportRepository.save(any(Report.class))).thenAnswer(call -> call.getArgument(0));

        ReportResponse response = reportService.withdrawReport("marko", 3L);

        assertEquals(ReportStatus.WITHDRAWN, response.status());
        assertEquals(ReportStatus.WITHDRAWN, report.getStatus());
        verify(reportRepository).save(report);
    }

    @Test
    public void withdrawReportFailsForAcceptedAndRejectedReports() {
        for (ReportStatus status : List.of(ReportStatus.ACCEPTED, ReportStatus.REJECTED)) {
            Report report = storedReport(4L, "marko", status);
            when(reportRepository.findById(4L)).thenReturn(Optional.of(report));

            ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                    () -> reportService.withdrawReport("marko", 4L));

            assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
            assertEquals(status, report.getStatus());
        }
        verify(reportRepository, never()).save(any(Report.class));
    }

    @Test
    public void withdrawReportFailsWhenAlreadyWithdrawn() {
        when(reportRepository.findById(6L))
                .thenReturn(Optional.of(storedReport(6L, "marko", ReportStatus.WITHDRAWN)));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> reportService.withdrawReport("marko", 6L));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(reportRepository, never()).save(any(Report.class));
    }

    @Test
    public void withdrawReportOfAnotherUserIsNotFound() {
        Report report = storedReport(8L, "ana", ReportStatus.NEW);
        when(reportRepository.findById(8L)).thenReturn(Optional.of(report));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> reportService.withdrawReport("marko", 8L));

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
        assertEquals(ReportStatus.NEW, report.getStatus());
        verify(reportRepository, never()).save(any(Report.class));
    }

    @Test
    public void withdrawUnknownReportIsNotFound() {
        when(reportRepository.findById(99L)).thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> reportService.withdrawReport("marko", 99L));

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
    }
}
