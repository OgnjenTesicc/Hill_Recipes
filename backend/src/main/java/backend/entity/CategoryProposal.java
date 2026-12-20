package backend.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/** A proposal of a user for a new ingredient category. */
@Entity
@Table(name = "category_proposals")
public class CategoryProposal {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "proposer_id", nullable = false)
    private User proposer;

    // The element the user needs the new category for, for example an ingredient.
    @Column(nullable = false)
    private String element;

    @Column(nullable = false, length = 100)
    private String proposedName;

    @Column(length = 1000)
    private String explanation;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private CategoryProposalStatus status = CategoryProposalStatus.PENDING;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    // The reason of a rejection or the note of a suggestion of another category.
    @Column(length = 500)
    private String decisionNote;

    // The existing category that the administrator suggests instead of a new one.
    @ManyToOne
    @JoinColumn(name = "suggested_category_id")
    private IngredientCategory suggestedCategory;

    private LocalDateTime decidedAt;

    public CategoryProposal() {
    }

    /** Creates a new pending proposal. */
    public CategoryProposal(User proposer, String element, String proposedName, String explanation) {
        this.proposer = proposer;
        this.element = element;
        this.proposedName = proposedName;
        this.explanation = explanation;
        this.status = CategoryProposalStatus.PENDING;
        this.createdAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public User getProposer() {
        return proposer;
    }

    public void setProposer(User proposer) {
        this.proposer = proposer;
    }

    public String getElement() {
        return element;
    }

    public void setElement(String element) {
        this.element = element;
    }

    public String getProposedName() {
        return proposedName;
    }

    public void setProposedName(String proposedName) {
        this.proposedName = proposedName;
    }

    public String getExplanation() {
        return explanation;
    }

    public void setExplanation(String explanation) {
        this.explanation = explanation;
    }

    public CategoryProposalStatus getStatus() {
        return status;
    }

    public void setStatus(CategoryProposalStatus status) {
        this.status = status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public String getDecisionNote() {
        return decisionNote;
    }

    public void setDecisionNote(String decisionNote) {
        this.decisionNote = decisionNote;
    }

    public IngredientCategory getSuggestedCategory() {
        return suggestedCategory;
    }

    public void setSuggestedCategory(IngredientCategory suggestedCategory) {
        this.suggestedCategory = suggestedCategory;
    }

    public LocalDateTime getDecidedAt() {
        return decidedAt;
    }

    public void setDecidedAt(LocalDateTime decidedAt) {
        this.decidedAt = decidedAt;
    }
}
