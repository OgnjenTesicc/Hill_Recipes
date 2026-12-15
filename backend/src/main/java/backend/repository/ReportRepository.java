package backend.repository;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import backend.entity.Report;
import backend.entity.ReportStatus;

public interface ReportRepository extends JpaRepository<Report, Long> {

    List<Report> findByReporterUsernameOrderByCreatedAtDesc(String username);

    List<Report> findByStatusInOrderByCreatedAtDescIdDesc(Collection<ReportStatus> statuses);
}
