
package backend.dto;

import java.util.ArrayList;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public class CreateRecipeRequest {

    @NotBlank(message = "Naziv recepta je obavezan.")
    @Size(max = 255, message = "Naziv može imati najviše 255 karaktera.")
    private String name;

    @NotNull(message = "Tip obroka je obavezan.")
    @Positive(message = "Tip obroka nije ispravan.")
    private Long mealTypeId;

    @NotNull(message = "Tip jela je obavezan.")
    @Positive(message = "Tip jela nije ispravan.")
    private Long dishTypeId;

    @NotNull(message = "Tip ishrane je obavezan.")
    @Positive(message = "Tip ishrane nije ispravan.")
    private Long dietTypeId;

    @NotNull(message = "Broj porcija je obavezan.")
    @Positive(message = "Broj porcija mora biti veći od nule.")
    private Integer servings;

    @NotNull(message = "Vreme pripreme je obavezno.")
    @Positive(message = "Vreme pripreme mora biti veće od nule.")
    private Integer preparationTime;

    @Valid
    private List<RecipeIngredientRequest> ingredients = new ArrayList<>();

    public CreateRecipeRequest() {
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public Long getMealTypeId() {
        return mealTypeId;
    }

    public void setMealTypeId(Long mealTypeId) {
        this.mealTypeId = mealTypeId;
    }

    public Long getDishTypeId() {
        return dishTypeId;
    }

    public void setDishTypeId(Long dishTypeId) {
        this.dishTypeId = dishTypeId;
    }

    public Long getDietTypeId() {
        return dietTypeId;
    }

    public void setDietTypeId(Long dietTypeId) {
        this.dietTypeId = dietTypeId;
    }

    public Integer getServings() {
        return servings;
    }

    public void setServings(Integer servings) {
        this.servings = servings;
    }

    public Integer getPreparationTime() {
        return preparationTime;
    }

    public void setPreparationTime(Integer preparationTime) {
        this.preparationTime = preparationTime;
    }

    public List<RecipeIngredientRequest> getIngredients() {
        return ingredients;
    }

    public void setIngredients(
            List<RecipeIngredientRequest> ingredients) {
        this.ingredients = ingredients;
    }
}
