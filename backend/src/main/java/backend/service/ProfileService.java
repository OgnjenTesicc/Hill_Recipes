package backend.service;

import java.nio.charset.StandardCharsets;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.util.UriUtils;
import backend.dto.ProfileResponse;
import backend.dto.UpdateProfileRequest;
import backend.entity.User;
import backend.repository.UserRepository;
import backend.repository.RecipeRepository;
import backend.dto.ChangePasswordRequest;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

@Service
public class ProfileService {

    private final UserRepository userRepository;
    private final ProfileImageService profileImageService;
    private final RecipeRepository recipeRepository;
    private final BCryptPasswordEncoder passwordEncoder =
            new BCryptPasswordEncoder();

    public ProfileService(
            UserRepository userRepository,
            ProfileImageService profileImageService,
            RecipeRepository recipeRepository) {

        this.userRepository = userRepository;
        this.profileImageService = profileImageService;
        this.recipeRepository = recipeRepository;
    }

    public ProfileResponse getProfile(String username) {

        User user = findActiveUser(username);

        return toProfileResponse(user);
    }

    @Transactional
    public ProfileResponse updateProfile(String username,
            UpdateProfileRequest request, MultipartFile image) {

        User user = findActiveUser(username);

        if (image != null) {

            String oldImage = user.getProfileImagePath();
            String newImage = profileImageService.saveImage(image);

            TransactionSynchronizationManager.registerSynchronization(
                    new TransactionSynchronization() {

                        @Override
                        public void afterCompletion(int status) {

                            if (status == STATUS_COMMITTED) {
                                profileImageService.deleteImage(oldImage);
                            } else if (status == STATUS_ROLLED_BACK) {
                                profileImageService.deleteImage(newImage);
                            }
                        }
                    });

            user.setProfileImagePath(newImage);
        }

        user.setRegion(normalize(request.getRegion()));
        user.setBiography(normalize(request.getBiography()));

        userRepository.save(user);

        return toProfileResponse(user);
    }

    public Resource getProfileImage(String username) {

        User user = findActiveUser(username);

        return profileImageService.loadImage(
                user.getProfileImagePath());
    }

    private User findActiveUser(String username) {

        return userRepository.findByUsername(username)
                .filter(User::isActive)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Korisnik nije pronađen."));
    }

    private ProfileResponse toProfileResponse(User user) {

        long publishedRecipeCount =
                recipeRepository.countByAuthorIdAndRemovedFalse(user.getId());

        String profileImageUrl = null;

        if (user.getProfileImagePath() != null) {
            profileImageUrl = "/api/profile/"
                    + UriUtils.encodePathSegment(
                            user.getUsername(), StandardCharsets.UTF_8)
                    + "/image";
        }

        return new ProfileResponse(
                user.getId(),
                user.getUsername(),
                profileImageUrl,
                user.getRegion(),
                user.getBiography(),
                publishedRecipeCount
        );
    }

    private String normalize(String value) {

        if (value == null || value.isBlank()) {
            return null;
        }

        return value.trim();
    }
    
    @Transactional
    public void changePassword(String username,
            ChangePasswordRequest request) {

        User user = findActiveUser(username);

        if (request.getOldPassword().getBytes(StandardCharsets.UTF_8).length > 72
                || !passwordEncoder.matches(
                        request.getOldPassword(), user.getPasswordHash())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Stara lozinka nije ispravna.");
        }

        if (request.getNewPassword().getBytes(StandardCharsets.UTF_8).length > 72) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Nova lozinka je predugačka.");
        }

        user.setPasswordHash(
                passwordEncoder.encode(request.getNewPassword()));

        userRepository.save(user);
    }
}