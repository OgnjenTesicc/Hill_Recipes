package backend.dto;

import jakarta.validation.constraints.Size;

public class UpdateProfileRequest {

    @Size(max = 255, message = "Region must not exceed 255 characters")
    private String region;

    @Size(max = 1000, message = "Biography must not exceed 1000 characters")
    private String biography;

    public UpdateProfileRequest() {
    }

    public String getRegion() {
        return region;
    }

    public void setRegion(String region) {
        this.region = region;
    }

    public String getBiography() {
        return biography;
    }

    public void setBiography(String biography) {
        this.biography = biography;
    }
}