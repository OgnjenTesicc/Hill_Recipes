package backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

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
import backend.entity.Report;
import backend.entity.ReportContentType;
import backend.entity.ReportStatus;
import backend.entity.User;
import backend.repository.ReportRepository;
import backend.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
public class ReportServiceTest {

    @Mock
    private ReportRepository reportRepository;

    @Mock
    private UserRepository userRepository;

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
    }
}
