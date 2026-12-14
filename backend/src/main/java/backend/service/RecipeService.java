
package backend.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import backend.dto.AllergenResponse;
import backend.dto.CreateRecipeRequest;
import backend.dto.RecipeDetailsResponse;
import backend.dto.RecipeIngredientRequest;
import backend.dto.RecipeIngredientResponse;
import backend.dto.RecipePageResponse;
import backend.dto.RecipeResponse;
import backend.entity.Ingredient;
import backend.entity.Recipe;
import backend.entity.RecipeIngredient;
import backend.entity.RecipeType;
import backend.entity.RecipeTypeKind;
import backend.entity.User;
import backend.repository.IngredientRepository;
import backend.repository.RecipeRepository;
import backend.repository.RecipeTypeRepository;
import backend.repository.UserRepository;

@Service
public class RecipeService {

    private final RecipeRepository recipeRepository;
    private final RecipeTypeRepository recipeTypeRepository;
    private final UserRepository userRepository;
    private final RecipeImageService recipeImageService;
    private final IngredientRepository ingredientRepository;

    public RecipeService(
            RecipeRepository recipeRepository,
            RecipeTypeRepository recipeTypeRepository,
            UserRepository userRepository,
            RecipeImageService recipeImageService,
            IngredientRepository ingredientRepository) {

        this.recipeRepository = recipeRepository;
        this.recipeTypeRepository = recipeTypeRepository;
        this.userRepository = userRepository;
        this.recipeImageService = recipeImageService;
        this.ingredientRepository = ingredientRepository;
    }

    @Transactional
    public RecipeResponse createRecipe(
            String username,
            CreateRecipeRequest request,
            MultipartFile image) {

        User author = userRepository.findByUsername(username)
                .filter(User::isActive)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Korisnik nije pronađen."));

        RecipeType mealType = findRecipeType(
                request.getMealTypeId(),
                RecipeTypeKind.MEAL);

        RecipeType dishType = findRecipeType(
                request.getDishTypeId(),
                RecipeTypeKind.DISH);

        RecipeType dietType = findRecipeType(
                request.getDietTypeId(),
                RecipeTypeKind.DIET);

        Recipe recipe = new Recipe();

        recipe.setName(request.getName().trim());
        recipe.setAuthor(author);
        recipe.setMealType(mealType);
        recipe.setDishType(dishType);
        recipe.setDietType(dietType);
        recipe.setServings(request.getServings());
        recipe.setPreparationTime(request.getPreparationTime());
        recipe.setAuthorRegion(author.getRegion());
        recipe.setCreatedAt(LocalDateTime.now());

        addRecipeIngredients(recipe, request.getIngredients());

        String imagePath = recipeImageService.saveImage(image);

        TransactionSynchronizationManager.registerSynchronization(
                new TransactionSynchronization() {

                    @Override
                    public void afterCompletion(int status) {

                        if (status == STATUS_ROLLED_BACK) {
                            recipeImageService.deleteImage(imagePath);
                        }
                    }
                });

        recipe.setMainImagePath(imagePath);

        Recipe savedRecipe = recipeRepository.save(recipe);

        return toRecipeResponse(savedRecipe);
    }

    private void addRecipeIngredients(
            Recipe recipe,
            List<RecipeIngredientRequest> ingredients) {

        if (ingredients == null || ingredients.isEmpty()) {
            return;
        }

        Set<Long> selectedIngredientIds = new HashSet<>();

        for (RecipeIngredientRequest request : ingredients) {

            if (request == null ||
                    request.getIngredientId() == null ||
                    request.getIngredientId() <= 0) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Izabrana namirnica nije ispravna.");
            }

            Long ingredientId = request.getIngredientId();

            if (!selectedIngredientIds.add(ingredientId)) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Ista namirnica ne može biti dodata više puta.");
            }

            Ingredient ingredient = ingredientRepository
                    .findById(ingredientId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Izabrana namirnica ne postoji."));

            BigDecimal quantity = request.getQuantity();

            if (quantity != null) {

                if (quantity.signum() <= 0) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Količina mora biti veća od nule.");
                }

                BigDecimal normalized = quantity.stripTrailingZeros();

                int integerDigits = Math.max(
                        0, normalized.precision() - normalized.scale());

                if (normalized.scale() > 3 || integerDigits > 9) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Količina može imati najviše 9 celih i 3 decimalne cifre.");
                }
            }

            RecipeIngredient recipeIngredient =
                    new RecipeIngredient();

            recipeIngredient.setIngredient(ingredient);
            recipeIngredient.setQuantity(quantity);

            recipe.addIngredient(recipeIngredient);
        }
    }

    private RecipeType findRecipeType(
            Long id, RecipeTypeKind expectedKind) {

        RecipeType recipeType = recipeTypeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Izabrani tip recepta ne postoji."));

        if (recipeType.getKind() != expectedKind) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Izabrana vrsta tipa recepta nije ispravna.");
        }

        return recipeType;
    }

    @Transactional(readOnly = true)
    public RecipePageResponse getRecipesByAuthor(
            String username, int page, int size) {

        if (page < 0 || size < 1 || size > 50) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Neispravni parametri paginacije.");
        }

        User author = userRepository.findByUsername(username)
                .filter(User::isActive)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Korisnik nije pronađen."));

        PageRequest pageable = PageRequest.of(
                page,
                size,
                Sort.by(
                        Sort.Order.desc("createdAt"),
                        Sort.Order.desc("id")
                )
        );

        Page<RecipeResponse> recipes = recipeRepository
                .findByAuthorIdAndRemovedFalse(author.getId(), pageable)
                .map(this::toRecipeResponse);

        return new RecipePageResponse(
                recipes.getContent(),
                recipes.getNumber(),
                recipes.getSize(),
                recipes.getTotalElements(),
                recipes.getTotalPages(),
                recipes.isLast()
        );
    }

    @Transactional(readOnly = true)
    public RecipeDetailsResponse getRecipeById(Long id) {

        Recipe recipe = recipeRepository.findByIdAndRemovedFalse(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Recept nije pronađen."));

        return toRecipeDetailsResponse(
                recipe, "/api/recipes/");
    }

    @Transactional(readOnly = true)
    public RecipeDetailsResponse getRecipeByIdForAdmin(
            Long id, String username) {

        requireAdmin(username);

        Recipe recipe = recipeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Recept nije pronađen."));

        return toRecipeDetailsResponse(
                recipe, "/api/admin/recipes/");
    }

    private List<RecipeIngredientResponse> getIngredientResponses(
            Recipe recipe) {

        return recipe.getIngredients().stream()
                .map(recipeIngredient -> {

                    Ingredient ingredient =
                            recipeIngredient.getIngredient();

                    return new RecipeIngredientResponse(
                            ingredient.getId(),
                            ingredient.getName(),
                            recipeIngredient.getQuantity(),
                            ingredient.getUnit(),
                            ingredient.getType(),
                            ingredient.getTextColor()
                    );
                })
                .toList();
    }

    private List<AllergenResponse> getRecipeAllergens(
            Recipe recipe) {

        return recipe.getIngredients().stream()
                .flatMap(recipeIngredient ->
                        recipeIngredient.getIngredient()
                                .getAllergens().stream())
                .map(AllergenResponse::from)
                .distinct()
                .sorted(Comparator.comparing(AllergenResponse::name))
                .toList();
    }

    private RecipeDetailsResponse toRecipeDetailsResponse(
            Recipe recipe, String baseUrl) {

        return new RecipeDetailsResponse(
                recipe.getId(),
                recipe.getName(),
                recipe.getAuthor().getUsername(),
                recipe.getMealType().getName(),
                recipe.getDishType().getName(),
                recipe.getDietType().getName(),
                recipe.getServings(),
                recipe.getPreparationTime(),
                baseUrl + recipe.getId() + "/image",
                recipe.getAuthorRegion(),
                recipe.getCreatedAt(),
                getIngredientResponses(recipe),
                getRecipeAllergens(recipe)
        );
    }

    public Resource getRecipeImage(Long id) {

        Recipe recipe = recipeRepository.findByIdAndRemovedFalse(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Recept nije pronađen."));

        return recipeImageService.loadImage(
                recipe.getMainImagePath());
    }

    @Transactional(readOnly = true)
    public Resource getRecipeImageForAdmin(
            Long id, String username) {

        requireAdmin(username);

        Recipe recipe = recipeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Recept nije pronađen."));

        return recipeImageService.loadImage(
                recipe.getMainImagePath());
    }

    @Transactional
    public void removeRecipeByAuthor(Long id, String username) {

        Recipe recipe = findRecipeForRemoval(id);

        if (!recipe.getAuthor().getUsername().equals(username)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Možete ukloniti samo sopstveni recept.");
        }

        removeRecipe(recipe);
    }

    @Transactional
    public void removeRecipeByAdmin(Long id, String username) {

        requireAdmin(username);

        Recipe recipe = findRecipeForRemoval(id);

        removeRecipe(recipe);
    }

    private Recipe findRecipeForRemoval(Long id) {

        return recipeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Recept nije pronađen."));
    }

    private void requireAdmin(String username) {

        User admin = userRepository.findByUsername(username)
                .filter(User::isActive)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Nemate administratorska ovlašćenja."));

        if (admin.getRole() == null ||
                !"ADMIN".equals(admin.getRole().getName())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Nemate administratorska ovlašćenja.");
        }
    }

    private void removeRecipe(Recipe recipe) {

        recipe.setRemoved(true);

        recipeRepository.save(recipe);
    }

    private RecipeResponse toRecipeResponse(Recipe recipe) {

        return new RecipeResponse(
                recipe.getId(),
                recipe.getName(),
                recipe.getAuthor().getUsername(),
                recipe.getMealType().getId(),
                recipe.getDishType().getId(),
                recipe.getDietType().getId(),
                recipe.getServings(),
                recipe.getPreparationTime(),
                "/api/recipes/" + recipe.getId() + "/image",
                recipe.getAuthorRegion(),
                recipe.getCreatedAt()
        );
    }
}
