package backend.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import backend.dto.AdminReportResponse;
import backend.service.AdminReportService;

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
}
