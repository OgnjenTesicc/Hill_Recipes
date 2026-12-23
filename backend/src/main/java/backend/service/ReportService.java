package backend.service;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import backend.dto.CreateReportRequest;
import backend.dto.ReportResponse;
import backend.entity.NotificationType;
import backend.entity.Report;
import backend.entity.ReportContentType;
import backend.entity.ReportStatus;
import backend.entity.User;
import backend.repository.ReportRepository;
import backend.repository.UserRepository;

@Service
public class ReportService {

    private static final Logger log = LoggerFactory.getLogger(ReportService.class);

    private static final String ADMIN_ROLE = "ADMIN";

    private final ReportRepository reportRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    public ReportService(ReportRepository reportRepository, UserRepository userRepository,
            NotificationService notificationService) {
        this.reportRepository = reportRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
    }

    /**
     * Stores a new report of a recipe, comment or photo with the status NEW and
     * sends a notification about it to every active administrator.
     *
     * There is no common transaction on purpose: the report is already saved
     * when the notifications are sent, so a failed one cannot undo it.
     */
    public ReportResponse createReport(String username, CreateReportRequest request) {
        User reporter = userRepository.findByUsername(username)
                .filter(User::isActive)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Korisnik nije pronađen."));

        Report report = new Report(reporter, request.getContentType(), request.getContentId(),
                request.getReason().trim(), normalize(request.getDescription()));

        Report saved = reportRepository.save(report);
        notifyAdministrators(saved);

        return toResponse(saved);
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

    private void notifyAdministrators(Report report) {
        try {
            String message = "Korisnik " + report.getReporter().getUsername()
                    + " je prijavio " + contentText(report.getContentType()) + ".";

            userRepository.findAll().stream()
                    .filter(User::isActive)
                    .filter(ReportService::isAdministrator)
                    .forEach(admin -> notifyAdministrator(admin, message, report.getId()));
        } catch (RuntimeException exception) {
            log.warn("Administrators were not notified about report {}", report.getId(), exception);
        }
    }

    /** A failed notification is only logged, so the other administrators still get theirs. */
    private void notifyAdministrator(User admin, String message, Long reportId) {
        try {
            notificationService.send(admin, NotificationType.REPORT, message, reportId);
        } catch (RuntimeException exception) {
            log.warn("Administrator {} was not notified about report {}",
                    admin.getUsername(), reportId, exception);
        }
    }

    private static boolean isAdministrator(User user) {
        return user.getRole() != null && ADMIN_ROLE.equals(user.getRole().getName());
    }

    private static String contentText(ReportContentType contentType) {
        return switch (contentType) {
            case RECIPE -> "recept";
            case COMMENT -> "komentar";
            case PHOTO -> "fotografiju";
        };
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
