package backend.dto;

public class ProfileResponse {

    private final Long id;
    private final String username;
    private final String profileImageUrl;
    private final String region;
    private final String biography;
    private final long publishedRecipeCount;

    public ProfileResponse(Long id, String username,
            String profileImageUrl, String region,
            String biography, long publishedRecipeCount) {
        this.id = id;
        this.username = username;
        this.profileImageUrl = profileImageUrl;
        this.region = region;
        this.biography = biography;
        this.publishedRecipeCount = publishedRecipeCount;
    }

    public Long getId() {
        return id;
    }

    public String getUsername() {
        return username;
    }

    public String getProfileImageUrl() {
        return profileImageUrl;
    }

    public String getRegion() {
        return region;
    }

    public String getBiography() {
        return biography;
    }

    public long getPublishedRecipeCount() {
        return publishedRecipeCount;
    }
}