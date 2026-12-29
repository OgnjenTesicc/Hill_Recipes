package backend.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import backend.dto.AdminUserResponse;
import backend.entity.Role;
import backend.entity.User;
import backend.repository.RoleRepository;
import backend.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
public class AdminUserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private RoleRepository roleRepository;

    @InjectMocks
    private AdminUserService adminUserService;

    private Role createRole(String name) {
        Role role = new Role();
        role.setName(name);
        return role;
    }

    private User createUser(Long id, boolean active, Role role) {
        User user = new User();
        user.setId(id);
        user.setUsername("user" + id);
        user.setEmail("user" + id + "@test.local");
        user.setActive(active);
        user.setRole(role);
        return user;
    }

    @Test
    public void getUsersReturnsUserInformation() {

        User admin = createUser(1L, true, createRole("ADMIN"));
        User user = createUser(2L, true, createRole("USER"));
        User inactiveUser = createUser(3L, false, null);

        when(userRepository.findAll(Sort.by("username")))
                .thenReturn(List.of(admin, user, inactiveUser));

        List<AdminUserResponse> result = adminUserService.getUsers();

        assertEquals(3, result.size());
        assertEquals(new AdminUserResponse(
                1L, "user1", "user1@test.local", "ADMIN", true), result.get(0));
        assertEquals(new AdminUserResponse(
                2L, "user2", "user2@test.local", "USER", true), result.get(1));
        assertEquals(new AdminUserResponse(
                3L, "user3", "user3@test.local", null, false), result.get(2));

        verify(userRepository).findAll(Sort.by("username"));
    }

    @Test
    public void assignAdminRoleSuccessfully() {

        User user = createUser(1L, true, createRole("USER"));
        Role adminRole = createRole("ADMIN");

        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(roleRepository.findByName("ADMIN")).thenReturn(Optional.of(adminRole));

        AdminUserResponse result = adminUserService.assignAdminRole(1L);

        assertEquals("ADMIN", result.role());
        assertSame(adminRole, user.getRole());
        verify(userRepository).save(user);
    }

    @Test
    public void assignAdminRoleToNonExistingUser() {

        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> adminUserService.assignAdminRole(99L));

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
        verify(userRepository, never()).save(any(User.class));
        verifyNoInteractions(roleRepository);
    }

    @Test
    public void assignAdminRoleToInactiveUser() {

        User user = createUser(1L, false, null);
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> adminUserService.assignAdminRole(1L));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        assertNull(user.getRole());
        verify(userRepository, never()).save(any(User.class));
        verifyNoInteractions(roleRepository);
    }

    @Test
    public void assignAdminRoleToExistingAdminKeepsRole() {

        Role role = createRole("ADMIN");
        User admin = createUser(1L, true, role);

        when(userRepository.findById(1L)).thenReturn(Optional.of(admin));

        AdminUserResponse result = adminUserService.assignAdminRole(1L);

        assertEquals("ADMIN", result.role());
        assertSame(role, admin.getRole());
        verify(userRepository, never()).save(any(User.class));
        verifyNoInteractions(roleRepository);
    }

    @Test
    public void assignAdminRoleWhenRoleIsMissing() {

        Role userRole = createRole("USER");
        User user = createUser(1L, true, userRole);

        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(roleRepository.findByName("ADMIN")).thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> adminUserService.assignAdminRole(1L));

        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, exception.getStatusCode());
        assertSame(userRole, user.getRole());
        verify(userRepository, never()).save(any(User.class));
    }
}
