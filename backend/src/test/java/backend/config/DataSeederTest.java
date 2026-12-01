package backend.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import backend.entity.Allergen;
import backend.entity.Ingredient;
import backend.entity.IngredientCategory;
import backend.entity.RecipeType;
import backend.entity.Role;
import backend.entity.User;
import backend.repository.AllergenRepository;
import backend.repository.IngredientCategoryRepository;
import backend.repository.IngredientRepository;
import backend.repository.RecipeTypeRepository;
import backend.repository.RoleRepository;
import backend.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
public class DataSeederTest {

    @Mock
    private RoleRepository roleRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private RecipeTypeRepository recipeTypeRepository;

    @Mock
    private IngredientCategoryRepository categoryRepository;

    @Mock
    private AllergenRepository allergenRepository;

    @Mock
    private IngredientRepository ingredientRepository;

    private DataSeeder seeder;

    @BeforeEach
    public void setUp() {
        seeder = new DataSeeder(roleRepository, userRepository, recipeTypeRepository, categoryRepository,
                allergenRepository, ingredientRepository, "admin", "admin@hillrecipes.local", "Admin123!",
                "Test1234!");
    }

    private Role role(String name) {
        Role role = new Role();
        role.setName(name);
        return role;
    }

    @Test
    public void emptyDatabaseGetsAllPredefinedLists() {
        when(roleRepository.findByName("USER")).thenReturn(Optional.of(role("USER")));
        when(roleRepository.findByName("ADMIN")).thenReturn(Optional.of(role("ADMIN")));

        IngredientCategory fruit = new IngredientCategory();
        fruit.setName("voće");
        when(categoryRepository.findAll()).thenReturn(List.of(fruit));
        when(allergenRepository.findAll()).thenReturn(List.of());

        seeder.run();

        // 8 meal types + 14 dish types + 6 diet types, as in the specification.
        verify(recipeTypeRepository, times(28)).save(any(RecipeType.class));
        verify(categoryRepository, times(8)).save(any(IngredientCategory.class));
        verify(allergenRepository, times(14)).save(any(Allergen.class));
    }

    @Test
    public void createsAdministratorAndTestUsers() {
        when(roleRepository.findByName("USER")).thenReturn(Optional.of(role("USER")));
        when(roleRepository.findByName("ADMIN")).thenReturn(Optional.of(role("ADMIN")));
        when(categoryRepository.findAll()).thenReturn(List.of());
        when(allergenRepository.findAll()).thenReturn(List.of());

        seeder.run();

        ArgumentCaptor<User> users = ArgumentCaptor.forClass(User.class);
        verify(userRepository, times(4)).save(users.capture());

        User admin = users.getAllValues().get(0);
        assertEquals("admin", admin.getUsername());
        assertEquals("ADMIN", admin.getRole().getName());
        assertEquals(true, admin.isActive());
        // The password is stored hashed, never in readable form.
        assertEquals(false, admin.getPasswordHash().contains("Admin123!"));
    }

    @Test
    public void secondRunAddsNothing() {
        when(roleRepository.findByName("USER")).thenReturn(Optional.of(role("USER")));
        when(roleRepository.findByName("ADMIN")).thenReturn(Optional.of(role("ADMIN")));
        when(recipeTypeRepository.existsByKindAndNameIgnoreCase(any(), anyString())).thenReturn(true);
        when(categoryRepository.existsByNameIgnoreCase(anyString())).thenReturn(true);
        when(allergenRepository.existsByNameIgnoreCase(anyString())).thenReturn(true);
        when(ingredientRepository.existsByNameIgnoreCase(anyString())).thenReturn(true);
        when(userRepository.existsByUsername(anyString())).thenReturn(true);
        when(categoryRepository.findAll()).thenReturn(List.of());
        when(allergenRepository.findAll()).thenReturn(List.of());

        seeder.run();

        verify(recipeTypeRepository, never()).save(any());
        verify(categoryRepository, never()).save(any());
        verify(allergenRepository, never()).save(any());
        verify(ingredientRepository, never()).save(any(Ingredient.class));
        verify(userRepository, never()).save(any());
    }
}
