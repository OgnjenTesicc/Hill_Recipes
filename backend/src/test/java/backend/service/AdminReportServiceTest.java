package backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import backend.dto.AdminReportResponse;
import backend.entity.NotificationType;
import backend.entity.Recipe;
import backend.entity.Report;
import backend.entity.ReportContentType;
import backend.entity.ReportStatus;
import backend.entity.User;
import backend.repository.RecipeRepository;
import backend.repository.ReportRepository;

@ExtendWith(MockitoExtension.class)
public class AdminReportServiceTest {

    @Mock
    private ReportRepository reportRepository;

    @Mock
    private RecipeRepository recipeRepository;

    @Mock
    private RecipeService recipeService;

    @Mock
    private NotificationService notificationService;

    @InjectMocks
    private AdminReportService adminReportService;

    private static Report report(Long id, ReportContentType type, Long contentId, ReportStatus status) {
        User reporter = new User();
        reporter.setUsername("marko");

        Report report = new Report();
        report.setId(id);
        report.setReporter(reporter);
        report.setContentType(type);
        report.setContentId(contentId);
        report.setReason("Spam");
        report.setDescription("Ponavlja se");
        report.setStatus(status);
        report.setCreatedAt(LocalDateTime.of(2026, 12, 1, 10, 0));
        return report;
    }

    private static Recipe recipe(Long id, String name, boolean removed) {
        Recipe recipe = new Recipe();
        recipe.setId(id);
        recipe.setName(name);
        recipe.setRemoved(removed);
        return recipe;
    }

    @Test
    public void activeReportsAreOnlyNewOnes() {
        when(reportRepository.findByStatusInOrderByCreatedAtDescIdDesc(List.of(ReportStatus.NEW)))
                .thenReturn(List.of(
                        report(2L, ReportContentType.RECIPE, 5L, ReportStatus.NEW),
                        report(1L, ReportContentType.COMMENT, 5L, ReportStatus.NEW)));
        when(recipeRepository.findAllById(List.of(5L)))
                .thenReturn(List.of(recipe(5L, "Gulaš", false)));

        List<AdminReportResponse> reports = adminReportService.getActiveReports();

        assertEquals(2, reports.size());
        assertEquals("Gulaš", reports.get(0).contentName());
        assertEquals("marko", reports.get(0).reporterUsername());
        assertEquals("Spam", reports.get(0).reason());
        assertFalse(reports.get(0).contentRemoved());
        // A comment with the same number must not get the name of the recipe.
        assertNull(reports.get(1).contentName());
    }

    @Test
    public void processedReportsAreAcceptedAndRejectedOnes() {
        when(reportRepository.findByStatusInOrderByCreatedAtDescIdDesc(
                List.of(ReportStatus.ACCEPTED, ReportStatus.REJECTED)))
                .thenReturn(List.of(report(3L, ReportContentType.RECIPE, 5L, ReportStatus.ACCEPTED)));
        when(recipeRepository.findAllById(List.of(5L)))
                .thenReturn(List.of(recipe(5L, "Gulaš", true)));

        List<AdminReportResponse> reports = adminReportService.getProcessedReports();

        assertEquals(1, reports.size());
        assertEquals(ReportStatus.ACCEPTED, reports.get(0).status());
        assertTrue(reports.get(0).contentRemoved());
    }

    @Test
    public void reportOfUnknownRecipeIsStillShown() {
        when(reportRepository.findById(4L))
                .thenReturn(Optional.of(report(4L, ReportContentType.RECIPE, 99L, ReportStatus.NEW)));
        when(recipeRepository.findById(99L)).thenReturn(Optional.empty());

        AdminReportResponse response = adminReportService.getReport(4L);

        assertEquals(99L, response.contentId());
        assertNull(response.contentName());
    }

    @Test
    public void unknownReportIsNotFound() {
        when(reportRepository.findById(99L)).thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> adminReportService.getReport(99L));

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
    }

    private Report storedRecipeReport(ReportStatus status, Recipe recipe) {
        Report report = report(7L, ReportContentType.RECIPE, 5L, status);
        when(reportRepository.findById(7L)).thenReturn(Optional.of(report));
        when(recipeRepository.findById(5L)).thenReturn(Optional.ofNullable(recipe));
        when(reportRepository.save(any(Report.class))).thenAnswer(call -> call.getArgument(0));
        return report;
    }

    @Test
    public void acceptRemovesTheRecipeAndNotifiesTheReporter() {
        Recipe recipe = recipe(5L, "Gulaš", false);
        Report report = storedRecipeReport(ReportStatus.NEW, recipe);
        doAnswer(call -> {
            recipe.setRemoved(true);
            return null;
        }).when(recipeService).removeRecipeByAdmin(5L, "admin");

        AdminReportResponse response = adminReportService.acceptReport("admin", 7L, true);

        assertEquals(ReportStatus.ACCEPTED, response.status());
        assertTrue(response.contentRemoved());
        verify(recipeService).removeRecipeByAdmin(5L, "admin");
        verify(notificationService).send(report.getReporter(), NotificationType.REPORT,
                "Vaša prijava (recept \"Gulaš\") je prihvaćena. Prijavljeni recept je uklonjen.");
    }

    @Test
    public void acceptCanKeepTheRecipe() {
        Report report = storedRecipeReport(ReportStatus.NEW, recipe(5L, "Gulaš", false));

        AdminReportResponse response = adminReportService.acceptReport("admin", 7L, false);

        assertEquals(ReportStatus.ACCEPTED, response.status());
        verify(recipeService, never()).removeRecipeByAdmin(any(), anyString());
        verify(notificationService).send(report.getReporter(), NotificationType.REPORT,
                "Vaša prijava (recept \"Gulaš\") je prihvaćena.");
    }

    @Test
    public void acceptWorksWhenTheRecipeIsAlreadyRemovedOrUnknown() {
        storedRecipeReport(ReportStatus.NEW, recipe(5L, "Gulaš", true));
        assertEquals(ReportStatus.ACCEPTED,
                adminReportService.acceptReport("admin", 7L, true).status());

        storedRecipeReport(ReportStatus.NEW, null);
        assertEquals(ReportStatus.ACCEPTED,
                adminReportService.acceptReport("admin", 7L, true).status());

        verify(recipeService, never()).removeRecipeByAdmin(any(), anyString());
    }

    @Test
    public void rejectStoresTheReasonAndSendsItToTheReporter() {
        Report report = storedRecipeReport(ReportStatus.NEW, recipe(5L, "Gulaš", false));

        AdminReportResponse response = adminReportService.rejectReport(7L, "  Sadržaj je u redu.  ");

        assertEquals(ReportStatus.REJECTED, response.status());
        assertEquals("Sadržaj je u redu.", response.rejectionReason());
        verify(notificationService).send(report.getReporter(), NotificationType.REPORT,
                "Vaša prijava (recept \"Gulaš\") je odbijena. Razlog: Sadržaj je u redu.");
        verifyNoInteractions(recipeService);
    }

    @Test
    public void rejectWithoutAReasonIsNotPossible() {
        for (String reason : new String[] { null, "", "   " }) {
            ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                    () -> adminReportService.rejectReport(7L, reason));
            assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        }
        verifyNoInteractions(reportRepository, notificationService);
    }

    @Test
    public void onlyNewReportsCanBeDecided() {
        for (ReportStatus status : List.of(
                ReportStatus.ACCEPTED, ReportStatus.REJECTED, ReportStatus.WITHDRAWN)) {
            when(reportRepository.findById(7L))
                    .thenReturn(Optional.of(report(7L, ReportContentType.RECIPE, 5L, status)));

            assertEquals(HttpStatus.CONFLICT, assertThrows(ResponseStatusException.class,
                    () -> adminReportService.acceptReport("admin", 7L, true)).getStatusCode());
            assertEquals(HttpStatus.CONFLICT, assertThrows(ResponseStatusException.class,
                    () -> adminReportService.rejectReport(7L, "Razlog")).getStatusCode());
        }
        verify(reportRepository, never()).save(any(Report.class));
        verifyNoInteractions(recipeService, notificationService);
    }
}
