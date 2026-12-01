package backend.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import backend.dto.ProfileResponse;
import backend.entity.User;
import backend.repository.UserRepository;

@Service
public class ProfileService {

    private final UserRepository userRepository;

    public ProfileService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public ProfileResponse getProfile(String username) {

        User user = userRepository.findByUsername(username)
                .filter(User::isActive)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));

        // TODO: Count published recipes when Recipe is implemented.
        long publishedRecipeCount = 0;

        return new ProfileResponse(
                user.getId(),
                user.getUsername(),
                null,
                user.getRegion(),
                user.getBiography(),
                publishedRecipeCount
        );
    }
}