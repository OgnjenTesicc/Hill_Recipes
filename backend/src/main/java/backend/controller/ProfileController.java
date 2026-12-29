package backend.controller;

import java.security.Principal;

import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import backend.dto.ProfileResponse;
import backend.dto.UpdateProfileRequest;
import backend.service.ProfileService;
import jakarta.validation.Valid;
import backend.dto.ChangePasswordRequest;
import org.springframework.web.bind.annotation.RequestBody;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    private final ProfileService profileService;

    public ProfileController(ProfileService profileService) {
        this.profileService = profileService;
    }

    @GetMapping
    public ResponseEntity<ProfileResponse> getMyProfile(
            Principal principal) {

        return ResponseEntity.ok(
                profileService.getProfile(principal.getName()));
    }

    @GetMapping("/{username}")
    public ResponseEntity<ProfileResponse> getProfile(
            @PathVariable("username") String username) {

        return ResponseEntity.ok(
                profileService.getProfile(username));
    }

    @PutMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ProfileResponse> updateProfile(
            Principal principal,
            @Valid @ModelAttribute UpdateProfileRequest request,
            @RequestParam(value = "image", required = false)
            MultipartFile image) {

        return ResponseEntity.ok(
                profileService.updateProfile(
                        principal.getName(), request, image));
    }

    @GetMapping("/{username}/image")
    public ResponseEntity<Resource> getProfileImage(
            @PathVariable("username") String username) {

        Resource image = profileService.getProfileImage(username);

        MediaType contentType = image.getFilename().endsWith(".png")
                ? MediaType.IMAGE_PNG
                : MediaType.IMAGE_JPEG;

        return ResponseEntity.ok()
                .contentType(contentType)
                .cacheControl(CacheControl.noStore())
                .body(image);
    }
    
    @PutMapping("/password")
    public ResponseEntity<Void> changePassword(
            Principal principal,
            @Valid @RequestBody ChangePasswordRequest request) {

        profileService.changePassword(
                principal.getName(), request);

        return ResponseEntity.noContent().build();
    }
}