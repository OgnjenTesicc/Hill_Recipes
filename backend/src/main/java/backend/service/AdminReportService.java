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

    public AdminReportService(ReportRepository reportRepository, RecipeRepository recipeRepository) {
        this.reportRepository = reportRepository;
        this.recipeRepository = recipeRepository;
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
                report.getCreatedAt());
    }
}
