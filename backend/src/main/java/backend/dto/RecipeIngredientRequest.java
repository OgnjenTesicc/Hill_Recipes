package backend.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public class RecipeIngredientRequest {

    @NotNull(message = "Namirnica je obavezna.")
    @Positive(message = "Izabrana namirnica nije ispravna.")
    private Long ingredientId;

    @Positive(message = "Količina mora biti veća od nule.")
    @Digits(
            integer = 9,
            fraction = 3,
            message = "Količina može imati najviše 9 celih i 3 decimalne cifre.")
    private BigDecimal quantity;

    public RecipeIngredientRequest() {
    }

    public Long getIngredientId() {
        return ingredientId;
    }

    public void setIngredientId(Long ingredientId) {
        this.ingredientId = ingredientId;
    }

    public BigDecimal getQuantity() {
        return quantity;
    }

    public void setQuantity(BigDecimal quantity) {
        this.quantity = quantity;
    }
}