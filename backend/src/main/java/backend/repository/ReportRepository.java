package backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import backend.entity.Report;

public interface ReportRepository extends JpaRepository<Report, Long> {

    List<Report> findByReporterUsernameOrderByCreatedAtDesc(String username);
}
