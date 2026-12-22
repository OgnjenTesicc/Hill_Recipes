package backend.config;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import backend.entity.Allergen;
import backend.entity.Ingredient;
import backend.entity.IngredientCategory;
import backend.entity.IngredientType;
import backend.entity.RecipeType;
import backend.entity.RecipeTypeKind;
import backend.entity.Role;
import backend.entity.User;
import backend.repository.AllergenRepository;
import backend.repository.IngredientCategoryRepository;
import backend.repository.IngredientRepository;
import backend.repository.RecipeTypeRepository;
import backend.repository.RoleRepository;
import backend.repository.UserRepository;

/**
 * Fills an empty database with the predefined lists from the specification,
 * allergens, ingredients, the predefined administrator and a few test users.
 * Every item is added only if it does not exist yet, so restarting the server
 * does not create duplicates and nothing already changed by an administrator
 * is overwritten.
 */
@Component
@Order(1)
public class DataSeeder implements CommandLineRunner {

    private static final List<String> MEAL_TYPES = List.of("doručak", "ručak", "večera", "glavna jela",
            "predjela", "salate", "deserti", "pića");

    private static final List<String> DISH_TYPES = List.of("supa", "čorba", "testenina", "pica", "sendvič",
            "burger", "rižoto", "jelo od mesa", "jelo od ribe", "jelo od povrća", "pekarski proizvod", "kolač",
            "torta", "palačinke");

    private static final List<String> DIET_TYPES = List.of("vegetarijanska", "veganska", "posna", "mrsna",
            "hrono", "peskatarijanska");

    private static final List<String> CATEGORIES = List.of("povrće", "voće", "meso", "riba",
            "mlečni proizvodi", "žitarice", "začini", "orašasti plodovi");

    private static final Map<String, String> ALLERGENS = Map.ofEntries(
            Map.entry("gluten", "Pšenica, raž, ječam, ovas i proizvodi od njih."),
            Map.entry("mleko", "Mleko i mlečni proizvodi, uključujući laktozu."),
            Map.entry("jaja", "Jaja i proizvodi od jaja."),
            Map.entry("riba", "Riba i proizvodi od ribe."),
            Map.entry("rakovi", "Rakovi i proizvodi od rakova."),
            Map.entry("mekušci", "Mekušci i proizvodi od mekušaca."),
            Map.entry("kikiriki", "Kikiriki i proizvodi od kikirikija."),
            Map.entry("orašasti plodovi", "Orasi, bademi, lešnici, indijski orasi i slično."),
            Map.entry("soja", "Soja i proizvodi od soje."),
            Map.entry("celer", "Celer i proizvodi od celera."),
            Map.entry("senf", "Senf i proizvodi od senfa."),
            Map.entry("susam", "Susam i proizvodi od susama."),
            Map.entry("sulfiti", "Sumpor dioksid i sulfiti."),
            Map.entry("lupina", "Lupina i proizvodi od lupine."));

    /** name, category, unit, type, colour (branded only), allergens */
    private record IngredientSeed(String name, String category, String unit, IngredientType type, String color,
            String... allergens) {
    }

    private static final List<IngredientSeed> INGREDIENTS = List.of(
            new IngredientSeed("paradajz", "povrće", "g", IngredientType.GENERIC, null),
            new IngredientSeed("krompir", "povrće", "g", IngredientType.GENERIC, null),
            new IngredientSeed("crni luk", "povrće", "g", IngredientType.GENERIC, null),
            new IngredientSeed("beli luk", "povrće", "g", IngredientType.GENERIC, null),
            new IngredientSeed("šargarepa", "povrće", "g", IngredientType.GENERIC, null),
            new IngredientSeed("paprika", "povrće", "g", IngredientType.GENERIC, null),
            new IngredientSeed("celer", "povrće", "g", IngredientType.GENERIC, null, "celer"),
            new IngredientSeed("jabuka", "voće", "g", IngredientType.GENERIC, null),
            new IngredientSeed("banana", "voće", "g", IngredientType.GENERIC, null),
            new IngredientSeed("limun", "voće", "kom", IngredientType.GENERIC, null),
            new IngredientSeed("pileće grudi", "meso", "g", IngredientType.GENERIC, null),
            new IngredientSeed("mleveno meso", "meso", "g", IngredientType.GENERIC, null),
            new IngredientSeed("slanina", "meso", "g", IngredientType.GENERIC, null),
            new IngredientSeed("losos", "riba", "g", IngredientType.GENERIC, null, "riba"),
            new IngredientSeed("tuna", "riba", "g", IngredientType.GENERIC, null, "riba"),
            new IngredientSeed("mleko", "mlečni proizvodi", "ml", IngredientType.GENERIC, null, "mleko"),
            new IngredientSeed("jaja", "mlečni proizvodi", "kom", IngredientType.GENERIC, null, "jaja"),
            new IngredientSeed("sir", "mlečni proizvodi", "g", IngredientType.GENERIC, null, "mleko"),
            new IngredientSeed("pavlaka", "mlečni proizvodi", "ml", IngredientType.GENERIC, null, "mleko"),
            new IngredientSeed("puter", "mlečni proizvodi", "g", IngredientType.GENERIC, null, "mleko"),
            new IngredientSeed("jogurt", "mlečni proizvodi", "ml", IngredientType.GENERIC, null, "mleko"),
            new IngredientSeed("brašno", "žitarice", "g", IngredientType.GENERIC, null, "gluten"),
            new IngredientSeed("pirinač", "žitarice", "g", IngredientType.GENERIC, null),
            new IngredientSeed("testenina", "žitarice", "g", IngredientType.GENERIC, null, "gluten"),
            new IngredientSeed("ovsene pahuljice", "žitarice", "g", IngredientType.GENERIC, null, "gluten"),
            new IngredientSeed("so", "začini", "g", IngredientType.GENERIC, null),
            new IngredientSeed("biber", "začini", "g", IngredientType.GENERIC, null),
            new IngredientSeed("origano", "začini", "g", IngredientType.GENERIC, null),
            new IngredientSeed("orasi", "orašasti plodovi", "g", IngredientType.GENERIC, null, "orašasti plodovi"),
            new IngredientSeed("badem", "orašasti plodovi", "g", IngredientType.GENERIC, null, "orašasti plodovi"),
            new IngredientSeed("kikiriki", "orašasti plodovi", "g", IngredientType.GENERIC, null, "kikiriki"),
            new IngredientSeed("Nutella", "orašasti plodovi", "g", IngredientType.BRANDED, "#8b4513", "mleko",
                    "orašasti plodovi", "soja"),
            new IngredientSeed("Alpsko mleko", "mlečni proizvodi", "ml", IngredientType.BRANDED, "#1e88e5", "mleko"),
            new IngredientSeed("Plazma keks", "žitarice", "g", IngredientType.BRANDED, "#c62828", "gluten", "mleko",
                    "soja"),
            new IngredientSeed("Vegeta", "začini", "g", IngredientType.BRANDED, "#e65100", "gluten", "celer", "soja"));

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final RecipeTypeRepository recipeTypeRepository;
    private final IngredientCategoryRepository categoryRepository;
    private final AllergenRepository allergenRepository;
    private final IngredientRepository ingredientRepository;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    private final String adminUsername;
    private final String adminEmail;
    private final String adminPassword;
    private final String testPassword;

    public DataSeeder(RoleRepository roleRepository, UserRepository userRepository,
            RecipeTypeRepository recipeTypeRepository, IngredientCategoryRepository categoryRepository,
            AllergenRepository allergenRepository, IngredientRepository ingredientRepository,
            @Value("${app.admin.username:admin}") String adminUsername,
            @Value("${app.admin.email:admin@hillrecipes.local}") String adminEmail,
            @Value("${app.admin.password:Admin123!}") String adminPassword,
            @Value("${app.seed.test-password:Test1234!}") String testPassword) {
        this.roleRepository = roleRepository;
        this.userRepository = userRepository;
        this.recipeTypeRepository = recipeTypeRepository;
        this.categoryRepository = categoryRepository;
        this.allergenRepository = allergenRepository;
        this.ingredientRepository = ingredientRepository;
        this.adminUsername = adminUsername;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
        this.testPassword = testPassword;
    }

    @Override
    @Transactional
    public void run(String... args) {
        Role userRole = findOrCreateRole("USER");
        Role adminRole = findOrCreateRole("ADMIN");

        seedRecipeTypes(RecipeTypeKind.MEAL, MEAL_TYPES);
        seedRecipeTypes(RecipeTypeKind.DISH, DISH_TYPES);
        seedRecipeTypes(RecipeTypeKind.DIET, DIET_TYPES);
        seedCategories();
        seedAllergens();
        seedIngredients();

        seedAdmin(adminRole);
        seedTestUsers(userRole);
    }

    private Role findOrCreateRole(String name) {
        return roleRepository.findByName(name).orElseGet(() -> {
            Role role = new Role();
            role.setName(name);
            return roleRepository.save(role);
        });
    }

    private void seedRecipeTypes(RecipeTypeKind kind, List<String> names) {
        for (String name : names) {
            if (!recipeTypeRepository.existsByKindAndNameIgnoreCase(kind, name)) {
                RecipeType type = new RecipeType();
                type.setKind(kind);
                type.setName(name);
                recipeTypeRepository.save(type);
            }
        }
    }

    private void seedCategories() {
        for (String name : CATEGORIES) {
            if (!categoryRepository.existsByNameIgnoreCase(name)) {
                IngredientCategory category = new IngredientCategory();
                category.setName(name);
                categoryRepository.save(category);
            }
        }
    }

    private void seedAllergens() {
        ALLERGENS.forEach((name, description) -> {
            if (!allergenRepository.existsByNameIgnoreCase(name)) {
                Allergen allergen = new Allergen();
                allergen.setName(name);
                allergen.setDescription(description);
                allergenRepository.save(allergen);
            }
        });
    }

    private void seedIngredients() {
        Map<String, IngredientCategory> categories = new java.util.HashMap<>();
        categoryRepository.findAll().forEach(c -> categories.put(c.getName().toLowerCase(), c));

        Map<String, Allergen> allergens = new java.util.HashMap<>();
        allergenRepository.findAll().forEach(a -> allergens.put(a.getName().toLowerCase(), a));

        for (IngredientSeed seed : INGREDIENTS) {
            if (ingredientRepository.existsByNameIgnoreCase(seed.name())) {
                continue;
            }

            Set<Allergen> linked = new HashSet<>();
            for (String allergenName : seed.allergens()) {
                linked.add(allergens.get(allergenName.toLowerCase()));
            }

            Ingredient ingredient = new Ingredient();
            ingredient.setName(seed.name());
            ingredient.setCategory(categories.get(seed.category().toLowerCase()));
            ingredient.setUnit(seed.unit());
            ingredient.setType(seed.type());
            ingredient.setTextColor(seed.color());
            ingredient.setAllergens(linked);
            ingredientRepository.save(ingredient);
        }
    }

    private void seedAdmin(Role adminRole) {
        if (userRepository.existsByUsername(adminUsername) || userRepository.existsByEmail(adminEmail)) {
            return;
        }

        saveUser(adminUsername, adminEmail, adminPassword, adminRole, null, null);
    }

    private void seedTestUsers(Role userRole) {
        saveTestUser("marko", userRole, "Srbija, Vojvodina", "Volim da kuvam tradicionalna jela.");
        saveTestUser("ana", userRole, "Srbija, Šumadija", "Pravim kolače i torte.");
        saveTestUser("petar", userRole, "Hrvatska, Dalmacija", null);
    }

    private void saveTestUser(String username, Role role, String region, String biography) {
        String email = username + "@test.local";

        if (userRepository.existsByUsername(username) || userRepository.existsByEmail(email)) {
            return;
        }

        saveUser(username, email, testPassword, role, region, biography);
    }

    private void saveUser(String username, String email, String password, Role role, String region,
            String biography) {
        User user = new User();
        user.setUsername(username);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setActive(true);
        user.setRole(role);
        user.setRegion(region);
        user.setBiography(biography);
        userRepository.save(user);
    }
}
