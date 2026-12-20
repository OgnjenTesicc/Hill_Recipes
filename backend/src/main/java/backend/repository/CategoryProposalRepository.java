package backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import backend.entity.CategoryProposal;
import backend.entity.CategoryProposalStatus;

public interface CategoryProposalRepository extends JpaRepository<CategoryProposal, Long> {

    List<CategoryProposal> findByProposerUsernameOrderByCreatedAtDescIdDesc(String username);

    List<CategoryProposal> findByStatusOrderByCreatedAtDescIdDesc(CategoryProposalStatus status);

    List<CategoryProposal> findByStatusNotOrderByDecidedAtDescIdDesc(CategoryProposalStatus status);
}
