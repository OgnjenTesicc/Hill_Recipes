package backend.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;

import backend.entity.Ingredient;
import backend.entity.Recipe;
import backend.entity.RecipeType;
import backend.entity.RecipeTypeKind;
import backend.entity.User;
import backend.repository.IngredientRepository;
import backend.repository.RecipeRepository;
import backend.repository.RecipeTypeRepository;
import backend.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
public class RecipeSeederTest {

    @Mock
    private RecipeRepository recipeRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private RecipeTypeRepository recipeTypeRepository;

    @Mock
    private IngredientRepository ingredientRepository;

    @TempDir
    Path imageDir;

    private RecipeSeeder seeder;

    @BeforeEach
    public void setUp() {
        seeder = new RecipeSeeder(recipeRepository, userRepository, recipeTypeRepository, ingredientRepository,
                imageDir.toString());
    }

    private static final List<String> MEALS = List.of("doručak", "ručak", "večera", "glavna jela", "deserti",
            "salate");
    private static final List<String> DISHES = List.of("čorba", "jelo od povrća", "testenina", "palačinke", "kolač",
            "sendvič", "rižoto", "pica");
    private static final List<String> DIETS = List.of("mrsna", "vegetarijanska", "peskatarijanska", "veganska",
            "posna");
    private static final List<String> INGREDIENTS = List.of("pileće grudi", "šargarepa", "celer", "crni luk", "so",
            "biber", "krompir", "paprika", "Vegeta", "testenina", "losos", "pavlaka", "beli luk", "brašno",
            "mleko", "jaja", "Nutella", "jabuka", "puter", "paradajz", "origano", "tuna", "limun", "pirinač",
            "sir");

    private List<RecipeType> types(RecipeTypeKind kind, List<String> names) {
        return names.stream().map(n -> {
            RecipeType type = new RecipeType();
            type.setKind(kind);
            type.setName(n);
            return type;
        }).toList();
    }

    private void givenSeededLists() {
        lenient().when(recipeTypeRepository.findByKindOrderByNameAsc(RecipeTypeKind.MEAL))
                .thenReturn(types(RecipeTypeKind.MEAL, MEALS));
        lenient().when(recipeTypeRepository.findByKindOrderByNameAsc(RecipeTypeKind.DISH))
                .thenReturn(types(RecipeTypeKind.DISH, DISHES));
        lenient().when(recipeTypeRepository.findByKindOrderByNameAsc(RecipeTypeKind.DIET))
                .thenReturn(types(RecipeTypeKind.DIET, DIETS));

        when(ingredientRepository.findAll()).thenReturn(INGREDIENTS.stream().map(n -> {
            Ingredient ingredient = new Ingredient();
            ingredient.setName(n);
            return ingredient;
        }).toList());
    }

    private void givenUsers() {
        for (String name : List.of("marko", "ana", "petar")) {
            User user = new User();
            user.setId((long) name.length());
            user.setUsername(name);
            user.setRegion("Srbija");
            when(userRepository.findByUsername(name)).thenReturn(Optional.of(user));
        }
    }

    @Test
    public void addsRecipesOfAllThreeTestUsers() {
        givenSeededLists();
        givenUsers();
        when(recipeRepository.findByAuthorId(any(), any(Pageable.class))).thenReturn(new PageImpl<>(List.of()));

        seeder.run();

        ArgumentCaptor<Recipe> saved = ArgumentCaptor.forClass(Recipe.class);
        verify(recipeRepository, org.mockito.Mockito.times(9)).save(saved.capture());

        List<Recipe> recipes = saved.getAllValues();
        assertEquals(3, recipes.stream().map(r -> r.getAuthor().getUsername()).distinct().count());
        assertTrue(recipes.stream().allMatch(r -> r.getMainImagePath() != null && !r.getIngredients().isEmpty()
                && !r.getSteps().isEmpty()));
        // Some recipes have extra photos and some do not.
        assertTrue(recipes.stream().anyMatch(r -> !r.getAdditionalImages().isEmpty()));
        assertTrue(recipes.stream().anyMatch(r -> r.getAdditionalImages().isEmpty()));
        // Different meal types and diets are covered.
        assertTrue(recipes.stream().map(r -> r.getMealType().getName()).distinct().count() >= 5);
        assertTrue(recipes.stream().map(r -> r.getDietType().getName()).distinct().count() >= 5);
        // Image file names are valid for the image endpoint and the files exist.
        assertTrue(recipes.stream().allMatch(r -> r.getMainImagePath().matches("[a-f0-9-]{36}\\.jpg")
                && imageDir.resolve(r.getMainImagePath()).toFile().isFile()));
    }

    @Test
    public void secondRunAddsNothing() {
        givenSeededLists();
        givenUsers();

        List<Recipe> existing = new ArrayList<>();
        for (String name : List.of("Pileća čorba", "Krompir paprikaš", "Testenina sa lososom",
                "Palačinke sa Nutellom", "Pita od jabuka", "Salata od paradajza", "Sendvič sa tunjevinom",
                "Rižoto sa piletinom", "Posna pica")) {
            Recipe recipe = new Recipe();
            recipe.setName(name);
            existing.add(recipe);
        }
        when(recipeRepository.findByAuthorId(any(), any(Pageable.class))).thenReturn(new PageImpl<>(existing));

        seeder.run();

        verify(recipeRepository, never()).save(any(Recipe.class));
        assertEquals(0, imageDir.toFile().list().length);
    }

    @Test
    public void withoutTestUsersNothingIsAdded() {
        when(ingredientRepository.findAll()).thenReturn(List.of());
        when(userRepository.findByUsername(any())).thenReturn(Optional.empty());

        seeder.run();

        verify(recipeRepository, never()).save(any(Recipe.class));
    }
}
