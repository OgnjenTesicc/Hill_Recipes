package backend.dto;

import java.time.LocalDateTime;

import backend.entity.CategoryProposal;
import backend.entity.CategoryProposalStatus;

public record AdminCategoryProposalResponse(
        Long id,
        String proposerUsername,
        String element,
        String proposedName,
        String explanation,
        CategoryProposalStatus status,
        LocalDateTime createdAt,
        String decisionNote,
        Long suggestedCategoryId,
        String suggestedCategoryName,
        LocalDateTime decidedAt) {

    public static AdminCategoryProposalResponse from(CategoryProposal proposal) {
        return new AdminCategoryProposalResponse(
                proposal.getId(),
                proposal.getProposer().getUsername(),
                proposal.getElement(),
                proposal.getProposedName(),
                proposal.getExplanation(),
                proposal.getStatus(),
                proposal.getCreatedAt(),
                proposal.getDecisionNote(),
                proposal.getSuggestedCategory() == null ? null : proposal.getSuggestedCategory().getId(),
                proposal.getSuggestedCategory() == null ? null : proposal.getSuggestedCategory().getName(),
                proposal.getDecidedAt());
    }
}
