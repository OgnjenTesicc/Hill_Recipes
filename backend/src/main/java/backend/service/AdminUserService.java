package backend.service;

import java.util.List;

import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import backend.dto.AdminUserResponse;
import backend.entity.Role;
import backend.entity.User;
import backend.repository.RoleRepository;
import backend.repository.UserRepository;

@Service
public class AdminUserService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;

    public AdminUserService(UserRepository userRepository,
            RoleRepository roleRepository) {

        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
    }

    @Transactional(readOnly = true)
    public List<AdminUserResponse> getUsers() {

        return userRepository.findAll(Sort.by("username")).stream()
                .map(AdminUserResponse::from)
                .toList();
    }

    @Transactional
    public AdminUserResponse assignAdminRole(Long id) {

        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Korisnik nije pronađen."));

        if (!user.isActive()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Nalog korisnika nije aktiviran.");
        }

        if (user.getRole() != null && "ADMIN".equals(user.getRole().getName())) {
            return AdminUserResponse.from(user);
        }

        Role adminRole = roleRepository.findByName("ADMIN")
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.INTERNAL_SERVER_ERROR,
                        "Administratorska uloga nije dostupna."));

        user.setRole(adminRole);
        userRepository.save(user);

        return AdminUserResponse.from(user);
    }
}
