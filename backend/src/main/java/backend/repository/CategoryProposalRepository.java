package backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import backend.entity.CategoryProposal;

public interface CategoryProposalRepository extends JpaRepository<CategoryProposal, Long> {

    List<CategoryProposal> findByProposerUsernameOrderByCreatedAtDescIdDesc(String username);
}
