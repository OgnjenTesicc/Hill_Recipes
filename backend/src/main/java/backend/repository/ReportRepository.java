package backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import backend.entity.Report;

public interface ReportRepository extends JpaRepository<Report, Long> {
}
