
package backend.entity;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.*;

@Entity
@Table(name = "recipes")
public class Recipe {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @ManyToOne(optional = false)
    @JoinColumn(name = "author_id", nullable = false)
    private User author;

    @ManyToOne(optional = false)
    @JoinColumn(name = "meal_type_id", nullable = false)
    private RecipeType mealType;

    @ManyToOne(optional = false)
    @JoinColumn(name = "dish_type_id", nullable = false)
    private RecipeType dishType;

    @ManyToOne(optional = false)
    @JoinColumn(name = "diet_type_id", nullable = false)
    private RecipeType dietType;

    @Column(nullable = false)
    private int servings;

    @Column(nullable = false)
    private int preparationTime;

    @Column(nullable = false)
    private String mainImagePath;

    @Column
    private String authorRegion;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false, columnDefinition = "boolean default false")
    private boolean removed = false;

    @OneToMany(
            mappedBy = "recipe",
            cascade = CascadeType.ALL,
            orphanRemoval = true)
    private List<RecipeIngredient> ingredients = new ArrayList<>();

    public Recipe() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public User getAuthor() {
        return author;
    }

    public void setAuthor(User author) {
        this.author = author;
    }

    public RecipeType getMealType() {
        return mealType;
    }

    public void setMealType(RecipeType mealType) {
        this.mealType = mealType;
    }

    public RecipeType getDishType() {
        return dishType;
    }

    public void setDishType(RecipeType dishType) {
        this.dishType = dishType;
    }

    public RecipeType getDietType() {
        return dietType;
    }

    public void setDietType(RecipeType dietType) {
        this.dietType = dietType;
    }

    public int getServings() {
        return servings;
    }

    public void setServings(int servings) {
        this.servings = servings;
    }

    public int getPreparationTime() {
        return preparationTime;
    }

    public void setPreparationTime(int preparationTime) {
        this.preparationTime = preparationTime;
    }

    public String getMainImagePath() {
        return mainImagePath;
    }

    public void setMainImagePath(String mainImagePath) {
        this.mainImagePath = mainImagePath;
    }

    public String getAuthorRegion() {
        return authorRegion;
    }

    public void setAuthorRegion(String authorRegion) {
        this.authorRegion = authorRegion;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public boolean isRemoved() {
        return removed;
    }

    public void setRemoved(boolean removed) {
        this.removed = removed;
    }

    public List<RecipeIngredient> getIngredients() {
        return ingredients;
    }

    public void addIngredient(RecipeIngredient ingredient) {
        ingredients.add(ingredient);
        ingredient.setRecipe(this);
    }

    public void removeIngredient(RecipeIngredient ingredient) {
        ingredients.remove(ingredient);
        ingredient.setRecipe(null);
    }
}
