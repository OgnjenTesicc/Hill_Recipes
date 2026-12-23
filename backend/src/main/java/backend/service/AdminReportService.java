package backend.service;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import backend.dto.AdminReportResponse;
import backend.entity.NotificationType;
import backend.entity.Recipe;
import backend.entity.Report;
import backend.entity.ReportContentType;
import backend.entity.ReportStatus;
import backend.repository.RecipeRepository;
import backend.repository.ReportRepository;

/** Reports of all users, for the administrator. */
@Service
public class AdminReportService {

    private final ReportRepository reportRepository;
    private final RecipeRepository recipeRepository;
    private final RecipeService recipeService;
    private final NotificationService notificationService;

    public AdminReportService(ReportRepository reportRepository, RecipeRepository recipeRepository,
            RecipeService recipeService, NotificationService notificationService) {
        this.reportRepository = reportRepository;
        this.recipeRepository = recipeRepository;
        this.recipeService = recipeService;
        this.notificationService = notificationService;
    }

    /** Reports that wait for a decision, the newest first. */
    @Transactional(readOnly = true)
    public List<AdminReportResponse> getActiveReports() {
        return findByStatuses(List.of(ReportStatus.NEW));
    }

    /** Accepted and rejected reports, the newest first. Withdrawn ones are left out. */
    @Transactional(readOnly = true)
    public List<AdminReportResponse> getProcessedReports() {
        return findByStatuses(List.of(ReportStatus.ACCEPTED, ReportStatus.REJECTED));
    }

    @Transactional(readOnly = true)
    public AdminReportResponse getReport(Long id) {
        Report report = findReport(id);
        return toResponse(report, findReportedRecipe(report));
    }

    /**
     * Accepts a new report and tells the reporter about it. The reported recipe
     * is removed when the administrator has chosen so.
     */
    @Transactional
    public AdminReportResponse acceptReport(String adminUsername, Long id, boolean removeContent) {
        Report report = findNewReport(id);
        Recipe recipe = findReportedRecipe(report);

        boolean remove = removeContent && recipe != null && !recipe.isRemoved();
        if (remove) {
            recipeService.removeRecipeByAdmin(recipe.getId(), adminUsername);
        }

        report.setStatus(ReportStatus.ACCEPTED);
        Report saved = reportRepository.save(report);

        notificationService.send(saved.getReporter(), NotificationType.REPORT,
                "Vaša prijava (" + contentText(saved, recipe) + ") je prihvaćena."
                        + (remove ? " Prijavljeni recept je uklonjen." : ""));

        return toResponse(saved, recipe);
    }

    /** Rejects a new report and tells the reporter the reason. */
    @Transactional
    public AdminReportResponse rejectReport(Long id, String reason) {
        if (reason == null || reason.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Razlog odbijanja je obavezan.");
        }

        Report report = findNewReport(id);
        Recipe recipe = findReportedRecipe(report);

        report.setStatus(ReportStatus.REJECTED);
        report.setRejectionReason(reason.trim());
        Report saved = reportRepository.save(report);

        notificationService.send(saved.getReporter(), NotificationType.REPORT,
                "Vaša prijava (" + contentText(saved, recipe) + ") je odbijena. Razlog: "
                        + saved.getRejectionReason());

        return toResponse(saved, recipe);
    }

    private List<AdminReportResponse> findByStatuses(Collection<ReportStatus> statuses) {
        List<Report> reports = reportRepository.findByStatusInOrderByCreatedAtDescIdDesc(statuses);

        // All reported recipes are loaded with one query.
        List<Long> recipeIds = reports.stream()
                .filter(report -> report.getContentType() == ReportContentType.RECIPE)
                .map(Report::getContentId)
                .distinct()
                .toList();
        Map<Long, Recipe> recipes = recipeRepository.findAllById(recipeIds).stream()
                .collect(Collectors.toMap(Recipe::getId, Function.identity()));

        return reports.stream()
                .map(report -> toResponse(report,
                        report.getContentType() == ReportContentType.RECIPE
                                ? recipes.get(report.getContentId())
                                : null))
                .toList();
    }

    private Report findReport(Long id) {
        return reportRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Prijava nije pronađena."));
    }

    private Report findNewReport(Long id) {
        Report report = findReport(id);
        if (report.getStatus() == ReportStatus.WITHDRAWN) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Korisnik je povukao ovu prijavu.");
        }
        if (report.getStatus() != ReportStatus.NEW) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Prijava je već obrađena.");
        }
        return report;
    }

    /** What was reported, for the message to the reporter, e.g. recept "Gulaš". */
    private static String contentText(Report report, Recipe recipe) {
        if (recipe != null) {
            return "recept \"" + recipe.getName() + "\"";
        }
        return switch (report.getContentType()) {
            case RECIPE -> "recept";
            case COMMENT -> "komentar";
            case PHOTO -> "fotografija";
        };
    }

    /** The reported recipe (also a removed one), or null for other content. */
    private Recipe findReportedRecipe(Report report) {
        if (report.getContentType() != ReportContentType.RECIPE) {
            return null;
        }
        return recipeRepository.findById(report.getContentId()).orElse(null);
    }

    private static AdminReportResponse toResponse(Report report, Recipe recipe) {
        return new AdminReportResponse(
                report.getId(),
                report.getContentType(),
                report.getContentId(),
                recipe == null ? null : recipe.getName(),
                recipe != null && recipe.isRemoved(),
                report.getReason(),
                report.getDescription(),
                report.getStatus(),
                report.getReporter().getUsername(),
                report.getCreatedAt(),
                report.getRejectionReason());
    }
}
