package backend.entity;

/** Status of a proposal of a new ingredient category. */
public enum CategoryProposalStatus {
    PENDING,
    APPROVED,
    // A rejected proposal can carry a suggestion of another, existing category.
    REJECTED
}
