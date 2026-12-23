package backend.dto;

import java.time.LocalDateTime;

import backend.entity.CategoryProposal;
import backend.entity.CategoryProposalStatus;

public record CategoryProposalResponse(
        Long id,
        String element,
        String proposedName,
        String explanation,
        CategoryProposalStatus status,
        LocalDateTime createdAt,
        String decisionNote,
        String suggestedCategoryName) {

    public static CategoryProposalResponse from(CategoryProposal proposal) {
        return new CategoryProposalResponse(
                proposal.getId(),
                proposal.getElement(),
                proposal.getProposedName(),
                proposal.getExplanation(),
                proposal.getStatus(),
                proposal.getCreatedAt(),
                proposal.getDecisionNote(),
                proposal.getSuggestedCategory() == null ? null : proposal.getSuggestedCategory().getName());
    }
}
