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
import org.springframework.web.server.ResponseStatusException;

import backend.dto.ProfileResponse;
import backend.entity.User;
import backend.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
public class ProfileServiceTest {

    @Mock
    private UserRepository userRepository;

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

        ProfileResponse response =
                profileService.getProfile("testuser");

        assertEquals(1L, response.getId());
        assertEquals("testuser", response.getUsername());
        assertEquals("Serbia", response.getRegion());
        assertEquals("I love cooking.", response.getBiography());
        assertNull(response.getProfileImageUrl());
        assertEquals(0L, response.getPublishedRecipeCount());

        verify(userRepository).findByUsername("testuser");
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

        assertEquals("User not found", exception.getReason());
    }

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

        assertEquals("User not found", exception.getReason());
    }
}