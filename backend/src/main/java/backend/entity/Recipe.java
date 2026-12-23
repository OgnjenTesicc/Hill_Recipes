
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

    @OneToMany(
            mappedBy = "recipe",
            cascade = CascadeType.ALL,
            orphanRemoval = true)
    @OrderBy("stepOrder ASC")
    private List<RecipeStep> steps = new ArrayList<>();

    @Column
    private String originCountry;

    @Column
    private String originRegion;

    @Column
    private String originCity;

    @Column(columnDefinition = "TEXT")
    private String story;

    @Column
    private String videoPath;

    @Column(length = 2048)
    private String videoUrl;

    @ElementCollection
    @CollectionTable(
            name = "recipe_additional_images",
            joinColumns = @JoinColumn(name = "recipe_id"))
    @Column(name = "image_path", nullable = false)
    @OrderColumn(name = "image_order")
    private List<String> additionalImages = new ArrayList<>();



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

    public String getOriginCountry() {
        return originCountry;
    }

    public void setOriginCountry(String originCountry) {
        this.originCountry = originCountry;
    }

    public String getOriginRegion() {
        return originRegion;
    }

    public void setOriginRegion(String originRegion) {
        this.originRegion = originRegion;
    }

    public String getOriginCity() {
        return originCity;
    }

    public void setOriginCity(String originCity) {
        this.originCity = originCity;
    }

    public String getStory() {
        return story;
    }

    public void setStory(String story) {
        this.story = story;
    }

    public String getVideoPath() {
        return videoPath;
    }

    public void setVideoPath(String videoPath) {
        this.videoPath = videoPath;
    }

    public String getVideoUrl() {
        return videoUrl;
    }

    public void setVideoUrl(String videoUrl) {
        this.videoUrl = videoUrl;
    }

    public List<String> getAdditionalImages() {
        return additionalImages;
    }

    public void addAdditionalImage(String imagePath) {
        additionalImages.add(imagePath);
    }

    public void removeAdditionalImage(String imagePath) {
        additionalImages.remove(imagePath);
    }

    public List<RecipeStep> getSteps() {
        return steps;
    }

    public void addStep(RecipeStep step) {
        step.setStepOrder(steps.size() + 1);
        steps.add(step);
        step.setRecipe(this);
    }
}
