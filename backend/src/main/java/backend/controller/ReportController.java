package backend.controller;

import java.security.Principal;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import backend.dto.CreateReportRequest;
import backend.dto.ReportResponse;
import backend.service.ReportService;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @PostMapping
    public ResponseEntity<ReportResponse> createReport(
            Principal principal,
            @Valid @RequestBody CreateReportRequest request) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(reportService.createReport(principal.getName(), request));
    }

    @GetMapping("/my")
    public List<ReportResponse> getMyReports(Principal principal) {
        return reportService.getMyReports(principal.getName());
    }

    @PutMapping("/{id}/withdraw")
    public ReportResponse withdrawReport(Principal principal, @PathVariable Long id) {
        return reportService.withdrawReport(principal.getName(), id);
    }
}
