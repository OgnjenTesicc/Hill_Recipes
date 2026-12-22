package backend.config;

import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.ClassPathResource;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import backend.entity.Ingredient;
import backend.entity.PreparationType;
import backend.entity.Recipe;
import backend.entity.RecipeIngredient;
import backend.entity.RecipeStep;
import backend.entity.RecipeType;
import backend.entity.RecipeTypeKind;
import backend.entity.User;
import backend.repository.IngredientRepository;
import backend.repository.RecipeRepository;
import backend.repository.RecipeTypeRepository;
import backend.repository.UserRepository;

/**
 * Adds a few test recipes of the test users, so that searching, filtering, rating and commenting can be
 * tried right after the server starts. A recipe is added only if its author does not have a recipe with
 * the same name yet, so restarting the server does not create duplicates.
 */
@Component
@Order(2)
public class RecipeSeeder implements CommandLineRunner {

    private static final Logger logger = LoggerFactory.getLogger(RecipeSeeder.class);

    private record Ing(String name, String quantity) {
    }

    private record Step(String title, String description, PreparationType type, Integer duration) {
    }

    /**
     * image: name of the photos in seed-images: name.jpg is the main one, name-2.jpg the additional one and
     * name-korakN.jpg the photo of step N. All except the main one are optional.
     */
    private record Seed(String author, String name, String meal, String dish, String diet, int servings,
            int minutes, String country, String region, String story, String image,
            List<Ing> ingredients, List<Step> steps) {
    }

    private static final List<Seed> RECIPES = List.of(
            new Seed("marko", "Pileća čorba", "ručak", "čorba", "mrsna", 4, 60, "Srbija", "Vojvodina",
                    "Čorba koju se u našoj kući kuva svake nedelje.", "corba",
                    List.of(new Ing("pileće grudi", "500"), new Ing("šargarepa", "150"), new Ing("celer", "100"),
                            new Ing("crni luk", "80"), new Ing("so", "5"), new Ing("biber", "2")),
                    List.of(new Step("Kuvanje mesa", "Piletinu stavite u hladnu vodu i kuvajte.",
                            PreparationType.BOILING, 30),
                            new Step("Dodavanje povrća", "Dodajte seckano povrće i kuvajte do mekoće.",
                                    PreparationType.BOILING, 25),
                            new Step("Služenje", "Začinite i poslužite toplo.", PreparationType.NO_HEAT, null))),
            new Seed("marko", "Krompir paprikaš", "glavna jela", "jelo od povrća", "vegetarijanska", 4, 45,
                    "Srbija", "Vojvodina", null, "paprikas",
                    List.of(new Ing("krompir", "800"), new Ing("crni luk", "150"), new Ing("paprika", "100"),
                            new Ing("Vegeta", "10"), new Ing("so", "5")),
                    List.of(new Step("Priprema", "Isecite krompir i luk na kockice.", PreparationType.OTHER, null),
                            new Step("Kuvanje", "Dinstajte luk, dodajte krompir i kuvajte do mekoće.",
                                    PreparationType.STEWING, 35))),
            new Seed("marko", "Testenina sa lososom", "ručak", "testenina", "peskatarijanska", 2, 25, null,
                    null, null, "testenina",
                    List.of(new Ing("testenina", "250"), new Ing("losos", "200"), new Ing("pavlaka", "150"),
                            new Ing("beli luk", "10")),
                    List.of(new Step("Testenina", "Skuvajte testeninu u slanoj vodi.", PreparationType.BOILING,
                            10),
                            new Step("Sos", "Ispecite lososa sa belim lukom i dodajte pavlaku.",
                                    PreparationType.FRYING, 10))),
            new Seed("ana", "Palačinke sa Nutellom", "deserti", "palačinke", "vegetarijanska", 4, 30, "Srbija",
                    "Šumadija", "Recept moje bake, uvek za nedeljni doručak.", "palacinke",
                    List.of(new Ing("brašno", "200"), new Ing("mleko", "400"), new Ing("jaja", "2"),
                            new Ing("Nutella", "100")),
                    List.of(new Step("Smesa", "Umutite brašno, mleko i jaja u glatku smesu.",
                            PreparationType.NO_HEAT, null),
                            new Step("Pečenje", "Pecite tanke palačinke sa obe strane.", PreparationType.FRYING,
                                    20),
                            new Step("Filovanje", "Premažite Nutellom i savijte.", PreparationType.NO_HEAT,
                                    null))),
            new Seed("ana", "Pita od jabuka", "deserti", "kolač", "vegetarijanska", 8, 70, "Srbija", "Šumadija",
                    null, "pita",
                    List.of(new Ing("brašno", "300"), new Ing("jabuka", "600"), new Ing("puter", "120"),
                            new Ing("jaja", "1")),
                    List.of(new Step("Testo", "Zamesite testo od brašna, putera i jajeta.",
                            PreparationType.NO_HEAT, null),
                            new Step("Pečenje", "Stavite testo i jabuke u kalup i pecite.",
                                    PreparationType.BAKING, 45))),
            new Seed("ana", "Salata od paradajza", "salate", "jelo od povrća", "veganska", 2, 10, null, null,
                    null, "salata",
                    List.of(new Ing("paradajz", "400"), new Ing("crni luk", "50"), new Ing("origano", "1"),
                            new Ing("so", "2")),
                    List.of(new Step("Sečenje", "Isecite paradajz i luk, začinite i promešajte.",
                            PreparationType.NO_HEAT, null))),
            new Seed("petar", "Sendvič sa tunjevinom", "doručak", "sendvič", "peskatarijanska", 1, 10,
                    "Hrvatska", "Dalmacija", "Brz doručak pred posao.", "sendvic",
                    List.of(new Ing("tuna", "120"), new Ing("jaja", "1"), new Ing("limun", "1")),
                    List.of(new Step("Priprema", "Skuvajte jaje i izmrvite ga sa tunjevinom.",
                            PreparationType.BOILING, 10),
                            new Step("Sklapanje", "Dodajte limun i napunite sendvič.", PreparationType.NO_HEAT,
                                    null))),
            new Seed("petar", "Rižoto sa piletinom", "večera", "rižoto", "mrsna", 3, 40, "Hrvatska",
                    "Dalmacija", null, "rizoto",
                    List.of(new Ing("pirinač", "300"), new Ing("pileće grudi", "300"), new Ing("crni luk", "80"),
                            new Ing("sir", "60"), new Ing("puter", "30")),
                    List.of(new Step("Dinstanje", "Dinstajte luk i piletinu na puteru.", PreparationType.STEWING,
                            10),
                            new Step("Kuvanje pirinča", "Dodajte pirinač i vodu, kuvajte uz mešanje.",
                                    PreparationType.BOILING, 20))),
            new Seed("petar", "Posna pica", "ručak", "pica", "posna", 4, 50, null, null, null, "pica",
                    List.of(new Ing("brašno", "400"), new Ing("paradajz", "300"), new Ing("origano", "2"),
                            new Ing("so", "5")),
                    List.of(new Step("Testo", "Zamesite testo od brašna i vode.", PreparationType.NO_HEAT, null),
                            new Step("Pečenje", "Prekrijte paradajzom i origanom i pecite.",
                                    PreparationType.BAKING, 25))));

    private final RecipeRepository recipeRepository;
    private final UserRepository userRepository;
    private final RecipeTypeRepository recipeTypeRepository;
    private final IngredientRepository ingredientRepository;
    private final Path uploadDirectory;

    public RecipeSeeder(RecipeRepository recipeRepository, UserRepository userRepository,
            RecipeTypeRepository recipeTypeRepository, IngredientRepository ingredientRepository,
            @Value("${app.upload.recipe-images-dir}") String uploadDirectory) {
        this.recipeRepository = recipeRepository;
        this.userRepository = userRepository;
        this.recipeTypeRepository = recipeTypeRepository;
        this.ingredientRepository = ingredientRepository;
        this.uploadDirectory = Paths.get(uploadDirectory).toAbsolutePath().normalize();
    }

    @Override
    @Transactional
    public void run(String... args) {
        Map<String, Ingredient> ingredients = new HashMap<>();
        ingredientRepository.findAll().forEach(i -> ingredients.put(i.getName().toLowerCase(), i));

        Map<String, Set<String>> existing = new HashMap<>();

        for (Seed seed : RECIPES) {
            User author = userRepository.findByUsername(seed.author()).orElse(null);

            if (author == null) {
                continue;
            }

            Set<String> names = existing.computeIfAbsent(seed.author(), a -> recipeRepository
                    .findByAuthorId(author.getId(), Pageable.unpaged()).map(Recipe::getName).stream()
                    .collect(Collectors.toSet()));

            if (names.contains(seed.name())) {
                continue;
            }

            Recipe recipe = build(seed, author, ingredients);

            if (recipe != null) {
                recipeRepository.save(recipe);
            }
        }
    }

    private Recipe build(Seed seed, User author, Map<String, Ingredient> ingredients) {
        RecipeType meal = findType(RecipeTypeKind.MEAL, seed.meal());
        RecipeType dish = findType(RecipeTypeKind.DISH, seed.dish());
        RecipeType diet = findType(RecipeTypeKind.DIET, seed.diet());

        if (meal == null || dish == null || diet == null) {
            return null;
        }

        Recipe recipe = new Recipe();
        recipe.setName(seed.name());
        recipe.setAuthor(author);
        recipe.setMealType(meal);
        recipe.setDishType(dish);
        recipe.setDietType(diet);
        recipe.setServings(seed.servings());
        recipe.setPreparationTime(seed.minutes());
        recipe.setAuthorRegion(author.getRegion());
        recipe.setCreatedAt(LocalDateTime.now());
        recipe.setOriginCountry(seed.country());
        recipe.setOriginRegion(seed.region());
        recipe.setStory(seed.story());

        for (Ing item : seed.ingredients()) {
            Ingredient ingredient = ingredients.get(item.name().toLowerCase());

            if (ingredient == null) {
                return null;
            }

            RecipeIngredient link = new RecipeIngredient();
            link.setIngredient(ingredient);
            link.setQuantity(new BigDecimal(item.quantity()));
            recipe.addIngredient(link);
        }

        for (Step item : seed.steps()) {
            RecipeStep step = new RecipeStep();
            step.setTitle(item.title());
            step.setDescription(item.description());
            step.setPreparationType(item.type());
            step.setDuration(item.duration());
            recipe.addStep(step);
        }

        try {
            String main = copyImage(seed.image());

            if (main == null) {
                logger.warn("Test recipe '{}' was not added: its main image is missing", seed.name());
                return null;
            }

            recipe.setMainImagePath(main);

            String extra = copyImage(seed.image() + "-2");

            if (extra != null) {
                recipe.addAdditionalImage(extra);
            }

            for (RecipeStep step : recipe.getSteps()) {
                String photo = copyImage(seed.image() + "-korak" + step.getStepOrder());

                if (photo != null) {
                    step.addImage(photo);
                }
            }
        } catch (IOException e) {
            logger.warn("Test recipe '{}' was not added: image could not be saved", seed.name(), e);
            return null;
        }

        return recipe;
    }

    private RecipeType findType(RecipeTypeKind kind, String name) {
        return recipeTypeRepository.findByKindOrderByNameAsc(kind).stream()
                .filter(t -> t.getName().equalsIgnoreCase(name)).findFirst().orElse(null);
    }

    /** Copies a photo to the uploads folder under a uuid name, like real uploads; null if there is none. */
    private String copyImage(String name) throws IOException {
        ClassPathResource resource = new ClassPathResource("seed-images/" + name + ".jpg");

        if (!resource.exists()) {
            return null;
        }

        String filename = UUID.randomUUID() + ".jpg";
        Files.createDirectories(uploadDirectory);

        try (InputStream input = resource.getInputStream()) {
            Files.copy(input, uploadDirectory.resolve(filename));
        }

        return filename;
    }
}
