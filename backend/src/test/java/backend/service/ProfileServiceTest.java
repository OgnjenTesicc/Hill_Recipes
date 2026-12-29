
package backend.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;

import backend.dto.ProfileResponse;
import backend.dto.UpdateProfileRequest;
import backend.entity.User;
import backend.repository.UserRepository;
import backend.repository.RecipeRepository;
import backend.dto.ChangePasswordRequest;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

@ExtendWith(MockitoExtension.class)
public class ProfileServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private ProfileImageService profileImageService;

    @Mock
    private RecipeRepository recipeRepository;

    @InjectMocks
    private ProfileService profileService;

    @Test
    public void getProfileSuccessfully() {

        User user = new User();
        user.setId(1L);
        user.setUsername("testuser");
        user.setActive(true);
        user.setRegion("Serbia");
        user.setBiography("I love cooking.");

        when(userRepository.findByUsername("testuser"))
                .thenReturn(Optional.of(user));

        when(recipeRepository.countByAuthorIdAndRemovedFalse(1L))
                .thenReturn(3L);

        ProfileResponse response =
                profileService.getProfile("testuser");

        assertEquals(1L, response.getId());
        assertEquals("testuser", response.getUsername());
        assertEquals("Serbia", response.getRegion());
        assertEquals("I love cooking.", response.getBiography());
        assertNull(response.getProfileImageUrl());
        assertEquals(3L, response.getPublishedRecipeCount());

        verify(userRepository).findByUsername("testuser");
        verify(recipeRepository).countByAuthorIdAndRemovedFalse(1L);
    }

    @Test
    public void getProfileWithoutBiography() {

        User user = new User();
        user.setId(1L);
        user.setUsername("testuser");
        user.setActive(true);
        user.setRegion("Serbia");

        when(userRepository.findByUsername("testuser"))
                .thenReturn(Optional.of(user));

        ProfileResponse response =
                profileService.getProfile("testuser");

        assertEquals("testuser", response.getUsername());
        assertNull(response.getBiography());
    }

    @Test
    public void getNonExistingProfile() {

        when(userRepository.findByUsername("unknown"))
                .thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> profileService.getProfile("unknown"));

        assertEquals(HttpStatus.NOT_FOUND,
                exception.getStatusCode());

        assertEquals("Korisnik nije pronađen.", exception.getReason());    }

    @Test
    public void getInactiveUserProfile() {

        User user = new User();
        user.setUsername("inactiveuser");
        user.setActive(false);

        when(userRepository.findByUsername("inactiveuser"))
                .thenReturn(Optional.of(user));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> profileService.getProfile("inactiveuser"));

        assertEquals(HttpStatus.NOT_FOUND,
                exception.getStatusCode());

        assertEquals("Korisnik nije pronađen.", exception.getReason());    }

    @Test
    public void updateProfileSuccessfully() {

        User user = new User();
        user.setId(1L);
        user.setUsername("testuser");
        user.setActive(true);
        user.setRegion("Serbia");
        user.setBiography("Old biography");

        UpdateProfileRequest request = new UpdateProfileRequest();
        request.setRegion("Vojvodina");
        request.setBiography("New biography");

        when(userRepository.findByUsername("testuser"))
                .thenReturn(Optional.of(user));

        ProfileResponse response =
                profileService.updateProfile("testuser", request, null);

        assertEquals("testuser", response.getUsername());
        assertEquals("Vojvodina", response.getRegion());
        assertEquals("New biography", response.getBiography());

        verify(userRepository).save(user);
        verifyNoInteractions(profileImageService);
    }

    @Test
    public void updateProfileKeepsExistingImage() {

        User user = new User();
        user.setUsername("testuser");
        user.setActive(true);
        user.setProfileImagePath("existing.png");

        UpdateProfileRequest request = new UpdateProfileRequest();
        request.setRegion("Serbia");

        when(userRepository.findByUsername("testuser"))
                .thenReturn(Optional.of(user));

        profileService.updateProfile("testuser", request, null);

        assertEquals("existing.png", user.getProfileImagePath());

        verify(userRepository).save(user);
        verifyNoInteractions(profileImageService);
    }

    @Test
    public void updateProfileRemovesBiography() {

        User user = new User();
        user.setUsername("testuser");
        user.setActive(true);
        user.setBiography("Old biography");

        UpdateProfileRequest request = new UpdateProfileRequest();
        request.setBiography("   ");

        when(userRepository.findByUsername("testuser"))
                .thenReturn(Optional.of(user));

        ProfileResponse response =
                profileService.updateProfile("testuser", request, null);

        assertNull(response.getBiography());

        verify(userRepository).save(user);
    }

    @Test
    public void updateProfileImageSuccessfully() {

        User user = new User();
        user.setUsername("testuser");
        user.setActive(true);
        user.setProfileImagePath("old.png");

        UpdateProfileRequest request = new UpdateProfileRequest();

        MockMultipartFile image = new MockMultipartFile(
                "image", "new.png", "image/png", new byte[] {1, 2, 3});

        when(userRepository.findByUsername("testuser"))
                .thenReturn(Optional.of(user));

        when(profileImageService.saveImage(image))
                .thenReturn("new.png");

        TransactionSynchronizationManager.initSynchronization();

        try {

            ProfileResponse response =
                    profileService.updateProfile("testuser", request, image);

            assertEquals("new.png", user.getProfileImagePath());
            assertEquals("/api/profile/testuser/image",
                    response.getProfileImageUrl());

            verify(profileImageService, never()).deleteImage("old.png");

            for (TransactionSynchronization synchronization :
                    TransactionSynchronizationManager.getSynchronizations()) {

                synchronization.afterCompletion(
                        TransactionSynchronization.STATUS_COMMITTED);
            }

            verify(profileImageService).deleteImage("old.png");
            verify(userRepository).save(user);

        } finally {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test
    public void deleteNewImageOnRollback() {

        User user = new User();
        user.setUsername("testuser");
        user.setActive(true);
        user.setProfileImagePath("old.png");

        UpdateProfileRequest request = new UpdateProfileRequest();

        MockMultipartFile image = new MockMultipartFile(
                "image", "new.png", "image/png", new byte[] {1, 2, 3});

        when(userRepository.findByUsername("testuser"))
                .thenReturn(Optional.of(user));

        when(profileImageService.saveImage(image))
                .thenReturn("new.png");

        TransactionSynchronizationManager.initSynchronization();

        try {

            profileService.updateProfile("testuser", request, image);

            for (TransactionSynchronization synchronization :
                    TransactionSynchronizationManager.getSynchronizations()) {

                synchronization.afterCompletion(
                        TransactionSynchronization.STATUS_ROLLED_BACK);
            }

            verify(profileImageService).deleteImage("new.png");
            verify(profileImageService, never()).deleteImage("old.png");

        } finally {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }
    
    @Test
    public void changePasswordSuccessfully() {

        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

        User user = new User();
        user.setUsername("testuser");
        user.setActive(true);
        user.setPasswordHash(encoder.encode("OldPassword123"));

        ChangePasswordRequest request = new ChangePasswordRequest();
        request.setOldPassword("OldPassword123");
        request.setNewPassword("NewPassword456");

        when(userRepository.findByUsername("testuser"))
                .thenReturn(Optional.of(user));

        profileService.changePassword("testuser", request);

        assertTrue(encoder.matches(
                "NewPassword456", user.getPasswordHash()));

        assertFalse(encoder.matches(
                "OldPassword123", user.getPasswordHash()));

        verify(userRepository).save(user);
    }
    
    @Test
    public void changePasswordWithIncorrectOldPassword() {

        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

        User user = new User();
        user.setUsername("testuser");
        user.setActive(true);

        String oldHash = encoder.encode("OldPassword123");
        user.setPasswordHash(oldHash);

        ChangePasswordRequest request = new ChangePasswordRequest();
        request.setOldPassword("WrongPassword123");
        request.setNewPassword("NewPassword456");

        when(userRepository.findByUsername("testuser"))
                .thenReturn(Optional.of(user));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> profileService.changePassword("testuser", request));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());

        assertEquals("Stara lozinka nije ispravna.",
                exception.getReason());

        assertEquals(oldHash, user.getPasswordHash());

        verify(userRepository, never()).save(any(User.class));
    }
    
    @Test
    public void changePasswordWithTooLongNewPassword() {

        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

        User user = new User();
        user.setUsername("testuser");
        user.setActive(true);
        user.setPasswordHash(encoder.encode("OldPassword123"));

        ChangePasswordRequest request = new ChangePasswordRequest();
        request.setOldPassword("OldPassword123");
        request.setNewPassword("Aa1" + "a".repeat(70));

        when(userRepository.findByUsername("testuser"))
                .thenReturn(Optional.of(user));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> profileService.changePassword("testuser", request));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());

        assertEquals("Nova lozinka je predugačka.",
                exception.getReason());

        verify(userRepository, never()).save(any(User.class));
    }
}
