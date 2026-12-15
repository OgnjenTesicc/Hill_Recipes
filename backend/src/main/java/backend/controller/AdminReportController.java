package backend.controller;

import java.security.Principal;
import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import backend.dto.AcceptReportRequest;
import backend.dto.AdminReportResponse;
import backend.dto.RejectReportRequest;
import backend.service.AdminReportService;
import jakarta.validation.Valid;

/** Only administrators can use these endpoints (see SecurityConfig, /api/admin/**). */
@RestController
@RequestMapping("/api/admin/reports")
public class AdminReportController {

    private final AdminReportService adminReportService;

    public AdminReportController(AdminReportService adminReportService) {
        this.adminReportService = adminReportService;
    }

    @GetMapping("/active")
    public List<AdminReportResponse> getActiveReports() {
        return adminReportService.getActiveReports();
    }

    @GetMapping("/processed")
    public List<AdminReportResponse> getProcessedReports() {
        return adminReportService.getProcessedReports();
    }

    @GetMapping("/{id}")
    public AdminReportResponse getReport(@PathVariable("id") Long id) {
        return adminReportService.getReport(id);
    }

    @PutMapping("/{id}/accept")
    public AdminReportResponse acceptReport(
            Principal principal,
            @PathVariable("id") Long id,
            @Valid @RequestBody AcceptReportRequest request) {
        return adminReportService.acceptReport(principal.getName(), id, request.removeContent());
    }

    @PutMapping("/{id}/reject")
    public AdminReportResponse rejectReport(
            @PathVariable("id") Long id,
            @Valid @RequestBody RejectReportRequest request) {
        return adminReportService.rejectReport(id, request.reason());
    }
}
