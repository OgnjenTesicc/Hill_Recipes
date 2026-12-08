package backend.service;

import java.time.LocalDateTime;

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
