package backend.dto;

import java.util.ArrayList;
import java.util.List;

import org.springframework.web.multipart.MultipartFile;

import backend.entity.PreparationType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public class RecipeStepRequest {

    @Positive(message = "Identifikator koraka nije ispravan.")
    private Long id;

    @NotBlank(message = "Naslov koraka je obavezan.")
    @Size(max = 255, message = "Naslov koraka može imati najviše 255 karaktera.")
    private String title;

    @NotBlank(message = "Opis koraka je obavezan.")
    private String description;

    @NotNull(message = "Tip pripreme je obavezan.")
    private PreparationType preparationType;

    @Positive(message = "Trajanje koraka mora biti veće od nule.")
    private Integer duration;

    private List<MultipartFile> images = new ArrayList<>();

    private List<@PositiveOrZero Integer> retainedImageIndexes =
            new ArrayList<>();

    public RecipeStepRequest() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public PreparationType getPreparationType() {
        return preparationType;
    }

    public void setPreparationType(
            PreparationType preparationType) {
        this.preparationType = preparationType;
    }

    public Integer getDuration() {
        return duration;
    }

    public void setDuration(Integer duration) {
        this.duration = duration;
    }

    public List<MultipartFile> getImages() {
        return images;
    }

    public void setImages(List<MultipartFile> images) {
        this.images = images;
    }

    public List<Integer> getRetainedImageIndexes() {
        return retainedImageIndexes;
    }

    public void setRetainedImageIndexes(
            List<Integer> retainedImageIndexes) {
        this.retainedImageIndexes = retainedImageIndexes;
    }
}