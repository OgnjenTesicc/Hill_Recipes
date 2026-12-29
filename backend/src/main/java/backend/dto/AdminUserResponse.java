package backend.dto;

import backend.entity.User;

public record AdminUserResponse(
        Long id,
        String username,
        String email,
        String role,
        boolean active) {

    public static AdminUserResponse from(User user) {

        return new AdminUserResponse(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getRole() == null ? null : user.getRole().getName(),
                user.isActive());
    }
}
