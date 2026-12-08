package backend.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import backend.dto.CreateReportRequest;
import backend.dto.ReportResponse;
import backend.entity.Report;
import backend.entity.ReportStatus;
import backend.entity.User;
import backend.repository.ReportRepository;
import backend.repository.UserRepository;

@Service
public class ReportService {

    private final ReportRepository reportRepository;
    private final UserRepository userRepository;

    public ReportService(ReportRepository reportRepository, UserRepository userRepository) {
        this.reportRepository = reportRepository;
        this.userRepository = userRepository;
    }

    /** Stores a new report of a recipe, comment or photo with the status NEW. */
    @Transactional
    public ReportResponse createReport(String username, CreateReportRequest request) {
        User reporter = userRepository.findByUsername(username)
                .filter(User::isActive)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Korisnik nije pronađen."));

        Report report = new Report();
        report.setReporter(reporter);
        report.setContentType(request.getContentType());
        report.setContentId(request.getContentId());
        report.setReason(request.getReason().trim());
        report.setDescription(normalize(request.getDescription()));
        report.setStatus(ReportStatus.NEW);
        report.setCreatedAt(LocalDateTime.now());

        return toResponse(reportRepository.save(report));
    }

    /** Returns only the reports of the given user, the newest first. */
    @Transactional(readOnly = true)
    public List<ReportResponse> getMyReports(String username) {
        return reportRepository.findByReporterUsernameOrderByCreatedAtDesc(username).stream()
                .map(ReportService::toResponse)
                .toList();
    }

    /**
     * Withdraws a report of the given user. It is possible only while the
     * report is still NEW. A report of another user is treated as not found.
     */
    @Transactional
    public ReportResponse withdrawReport(String username, Long reportId) {
        Report report = reportRepository.findById(reportId)
                .filter(found -> found.getReporter().getUsername().equals(username))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Prijava nije pronađena."));

        if (report.getStatus() == ReportStatus.WITHDRAWN) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Prijava je već povučena.");
        }
        if (report.getStatus() != ReportStatus.NEW) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Prijava je već obrađena i ne može se povući.");
        }

        report.setStatus(ReportStatus.WITHDRAWN);
        return toResponse(reportRepository.save(report));
    }

    static ReportResponse toResponse(Report report) {
        return new ReportResponse(
                report.getId(),
                report.getContentType(),
                report.getContentId(),
                report.getReason(),
                report.getDescription(),
                report.getStatus(),
                report.getCreatedAt());
    }

    private static String normalize(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
