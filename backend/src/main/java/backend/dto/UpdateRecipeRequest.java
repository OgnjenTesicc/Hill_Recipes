package backend.dto;

import java.util.ArrayList;
import java.util.List;

import jakarta.validation.constraints.PositiveOrZero;

public class UpdateRecipeRequest extends CreateRecipeRequest {

    private List<@PositiveOrZero Integer> retainedAdditionalImageIndexes =
            new ArrayList<>();

    private boolean retainUploadedVideo;

    public UpdateRecipeRequest() {
    }

    public List<Integer> getRetainedAdditionalImageIndexes() {
        return retainedAdditionalImageIndexes;
    }

    public void setRetainedAdditionalImageIndexes(
            List<Integer> retainedAdditionalImageIndexes) {
        this.retainedAdditionalImageIndexes =
                retainedAdditionalImageIndexes;
    }

    public boolean isRetainUploadedVideo() {
        return retainUploadedVideo;
    }

    public void setRetainUploadedVideo(
            boolean retainUploadedVideo) {
        this.retainUploadedVideo = retainUploadedVideo;
    }
}