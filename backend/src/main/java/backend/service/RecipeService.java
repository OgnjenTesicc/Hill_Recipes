
package backend.service;

import java.math.BigDecimal;
import java.net.URI;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.IntStream;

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
import backend.dto.RecipeStepRequest;
import backend.entity.PreparationType;
import backend.entity.RecipeStep;
import backend.dto.RecipeStepResponse;

@Service
public class RecipeService {

    private static final int MAX_ADDITIONAL_IMAGES = 10;

    private final RecipeRepository recipeRepository;
    private final RecipeTypeRepository recipeTypeRepository;
    private final UserRepository userRepository;
    private final RecipeImageService recipeImageService;
    private final IngredientRepository ingredientRepository;
    private final RecipeVideoService recipeVideoService;

    public RecipeService(
            RecipeRepository recipeRepository,
            RecipeTypeRepository recipeTypeRepository,
            UserRepository userRepository,
            RecipeImageService recipeImageService,
            IngredientRepository ingredientRepository,
            RecipeVideoService recipeVideoService) {

        this.recipeRepository = recipeRepository;
        this.recipeTypeRepository = recipeTypeRepository;
        this.userRepository = userRepository;
        this.recipeImageService = recipeImageService;
        this.ingredientRepository = ingredientRepository;
        this.recipeVideoService = recipeVideoService;
    }

    @Transactional
    public RecipeResponse createRecipe(
            String username,
            CreateRecipeRequest request,
            MultipartFile image) {

        return createRecipe(
                username,
                request,
                image,
                List.of(),
                null);
    }

    @Transactional
    public RecipeResponse createRecipe(
            String username,
            CreateRecipeRequest request,
            MultipartFile image,
            List<MultipartFile> additionalImages,
            MultipartFile video) {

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

        addRecipeIngredients(
                recipe, request.getIngredients());

        addRecipeInformation(recipe, request);

        List<MultipartFile> images =
                additionalImages == null
                        ? List.of()
                        : additionalImages;

        validateMedia(
                images, video, recipe.getVideoUrl());

        validateRecipeSteps(request.getSteps());

        List<String> savedImages = new ArrayList<>();
        List<String> savedVideos = new ArrayList<>();

        TransactionSynchronizationManager.registerSynchronization(
                new TransactionSynchronization() {

                    @Override
                    public void afterCompletion(int status) {

                        if (status == STATUS_ROLLED_BACK) {

                            savedImages.forEach(
                                    recipeImageService::deleteImage);

                            savedVideos.forEach(
                                    recipeVideoService::deleteVideo);
                        }
                    }
                });

        String imagePath =
                recipeImageService.saveImage(image);

        savedImages.add(imagePath);

        recipe.setMainImagePath(imagePath);

        for (MultipartFile additionalImage : images) {

            String additionalImagePath =
                    recipeImageService.saveImage(additionalImage);

            savedImages.add(additionalImagePath);

            recipe.addAdditionalImage(additionalImagePath);
        }

        if (video != null) {

            String videoPath =
                    recipeVideoService.saveVideo(video);

            savedVideos.add(videoPath);

            recipe.setVideoPath(videoPath);
        }

        addRecipeSteps(
                recipe,
                request.getSteps(),
                savedImages);

        Recipe savedRecipe = recipeRepository.save(recipe);

        return toRecipeResponse(savedRecipe);
    }

    private void addRecipeInformation(
            Recipe recipe,
            CreateRecipeRequest request) {

        recipe.setOriginCountry(
                normalizeOptionalText(
                        request.getOriginCountry()));

        recipe.setOriginRegion(
                normalizeOptionalText(
                        request.getOriginRegion()));

        recipe.setOriginCity(
                normalizeOptionalText(
                        request.getOriginCity()));

        recipe.setStory(
                normalizeOptionalText(
                        request.getStory()));

        recipe.setVideoUrl(
                normalizeOptionalText(
                        request.getVideoUrl()));
    }

    private String normalizeOptionalText(String value) {

        if (value == null || value.isBlank()) {
            return null;
        }

        return value.trim();
    }

    private void validateMedia(
            List<MultipartFile> additionalImages,
            MultipartFile video,
            String videoUrl) {

        if (additionalImages.size() > MAX_ADDITIONAL_IMAGES) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Možete dodati najviše 10 dodatnih fotografija.");
        }

        for (MultipartFile image : additionalImages) {

            if (image == null || image.isEmpty()) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Dodatna fotografija ne sme biti prazna.");
            }
        }

        if (video != null && video.isEmpty()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Izabrani video je prazan.");
        }

        if (video != null && videoUrl != null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Izaberite video-fajl ili unesite link, ne oba.");
        }

        if (videoUrl != null) {
            validateVideoUrl(videoUrl);
        }
    }

    private void validateVideoUrl(String videoUrl) {

        try {

            URI uri = URI.create(videoUrl);

            String scheme = uri.getScheme();

            boolean validUrl =
                    ("https".equalsIgnoreCase(scheme)
                            || "http".equalsIgnoreCase(scheme))
                    && uri.getHost() != null
                    && uri.getUserInfo() == null;

            if (!validUrl) {
                throw new IllegalArgumentException();
            }

        } catch (IllegalArgumentException e) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Unesite ispravan link do videa.");
        }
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

                BigDecimal normalized =
                        quantity.stripTrailingZeros();

                int integerDigits = Math.max(
                        0,
                        normalized.precision()
                                - normalized.scale());

                if (normalized.scale() > 3
                        || integerDigits > 9) {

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
                .findByAuthorIdAndRemovedFalse(
                        author.getId(), pageable)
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

        Recipe recipe = recipeRepository
                .findByIdAndRemovedFalse(id)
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
                .sorted(Comparator.comparing(
                        AllergenResponse::name))
                .toList();
    }

    private List<String> getAdditionalImageUrls(
            Recipe recipe, String baseUrl) {

        return IntStream.range(
                        0, recipe.getAdditionalImages().size())
                .mapToObj(index ->
                        baseUrl + recipe.getId()
                                + "/images/" + index)
                .toList();
    }

    private String getUploadedVideoUrl(
            Recipe recipe, String baseUrl) {

        if (recipe.getVideoPath() == null) {
            return null;
        }

        return baseUrl + recipe.getId() + "/video";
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
                getRecipeAllergens(recipe),
                recipe.getOriginCountry(),
                recipe.getOriginRegion(),
                recipe.getOriginCity(),
                recipe.getStory(),
                getAdditionalImageUrls(recipe, baseUrl),
                recipe.getVideoUrl(),
                getUploadedVideoUrl(recipe, baseUrl),
                getStepResponses(recipe, baseUrl)
        );
    }

    public Resource getRecipeImage(Long id) {

        Recipe recipe = recipeRepository
                .findByIdAndRemovedFalse(id)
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

    @Transactional(readOnly = true)
    public Resource getAdditionalImage(
            Long id, int index) {

        Recipe recipe = recipeRepository
                .findByIdAndRemovedFalse(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Recept nije pronađen."));

        return loadAdditionalImage(recipe, index);
    }

    @Transactional(readOnly = true)
    public Resource getAdditionalImageForAdmin(
            Long id, int index, String username) {

        requireAdmin(username);

        Recipe recipe = recipeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Recept nije pronađen."));

        return loadAdditionalImage(recipe, index);
    }

    private Resource loadAdditionalImage(
            Recipe recipe, int index) {

        if (index < 0
                || index >= recipe.getAdditionalImages().size()) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Dodatna fotografija nije pronađena.");
        }

        return recipeImageService.loadImage(
                recipe.getAdditionalImages().get(index));
    }

    @Transactional(readOnly = true)
    public Resource getRecipeVideo(Long id) {

        Recipe recipe = recipeRepository
                .findByIdAndRemovedFalse(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Recept nije pronađen."));

        return recipeVideoService.loadVideo(
                recipe.getVideoPath());
    }

    @Transactional(readOnly = true)
    public Resource getRecipeVideoForAdmin(
            Long id, String username) {

        requireAdmin(username);

        Recipe recipe = recipeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Recept nije pronađen."));

        return recipeVideoService.loadVideo(
                recipe.getVideoPath());
    }

    @Transactional
    public void removeRecipeByAuthor(
            Long id, String username) {

        Recipe recipe = findRecipeForRemoval(id);

        if (!recipe.getAuthor().getUsername().equals(username)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Možete ukloniti samo sopstveni recept.");
        }

        removeRecipe(recipe);
    }

    @Transactional
    public void removeRecipeByAdmin(
            Long id, String username) {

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

    private void validateRecipeSteps(List<RecipeStepRequest> steps) {

        if (steps == null || steps.isEmpty()) {
            return;
        }

        for (RecipeStepRequest request : steps) {

            if (request == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Korak pripreme nije ispravan.");
            }

            if (request.getTitle() == null
                    || request.getTitle().isBlank()
                    || request.getTitle().length() > 255) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Naslov koraka nije ispravan.");
            }

            if (request.getDescription() == null
                    || request.getDescription().isBlank()) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Opis koraka je obavezan.");
            }

            PreparationType type = request.getPreparationType();

            if (type == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Tip pripreme je obavezan.");
            }

            Integer duration = request.getDuration();

            boolean durationRequired =
                    type != PreparationType.NO_HEAT
                    && type != PreparationType.OTHER;

            if (durationRequired && duration == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Trajanje je obavezno za izabrani tip pripreme.");
            }

            if (duration != null && duration <= 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Trajanje koraka mora biti veće od nule.");
            }

            if (request.getImages() != null) {
                for (MultipartFile image : request.getImages()) {

                    if (image == null || image.isEmpty()) {
                        throw new ResponseStatusException(
                                HttpStatus.BAD_REQUEST,
                                "Fotografija koraka ne sme biti prazna.");
                    }
                }
            }
        }
    }

    private void addRecipeSteps(
            Recipe recipe,
            List<RecipeStepRequest> steps,
            List<String> savedImages) {

        if (steps == null || steps.isEmpty()) {
            return;
        }

        for (RecipeStepRequest request : steps) {

            RecipeStep step = new RecipeStep();

            step.setTitle(request.getTitle().trim());
            step.setDescription(request.getDescription().trim());
            step.setPreparationType(request.getPreparationType());
            step.setDuration(request.getDuration());

            if (request.getImages() != null) {

                for (MultipartFile image : request.getImages()) {

                    String imagePath = recipeImageService.saveImage(image);

                    savedImages.add(imagePath);

                    step.addImage(imagePath);
                }
            }

            recipe.addStep(step);
        }
    }


    private List<RecipeStepResponse> getStepResponses(
            Recipe recipe, String baseUrl) {

        return recipe.getSteps().stream()
                .sorted(Comparator.comparingInt(
                        RecipeStep::getStepOrder))
                .map(step -> new RecipeStepResponse(
                        step.getId(),
                        step.getStepOrder(),
                        step.getTitle(),
                        step.getDescription(),
                        step.getPreparationType(),
                        step.getDuration(),
                        IntStream.range(0, step.getImages().size())
                                .mapToObj(index ->
                                        baseUrl + recipe.getId()
                                                + "/steps/"
                                                + step.getStepOrder()
                                                + "/images/" + index)
                                .toList()
                ))
                .toList();
    }

    private Resource loadStepImage(
            Recipe recipe, int stepOrder, int imageIndex) {

        RecipeStep step = recipe.getSteps().stream()
                .filter(s -> s.getStepOrder() == stepOrder)
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Korak pripreme nije pronađen."));

        if (imageIndex < 0
                || imageIndex >= step.getImages().size()) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Fotografija koraka nije pronađena.");
        }

        return recipeImageService.loadImage(
                step.getImages().get(imageIndex));
    }

    @Transactional(readOnly = true)
    public Resource getStepImage(
            Long id, int stepOrder, int imageIndex) {

        Recipe recipe = recipeRepository
                .findByIdAndRemovedFalse(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Recept nije pronađen."));

        return loadStepImage(recipe, stepOrder, imageIndex);
    }

    @Transactional(readOnly = true)
    public Resource getStepImageForAdmin(
            Long id, int stepOrder, int imageIndex,
            String username) {

        requireAdmin(username);

        Recipe recipe = recipeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Recept nije pronađen."));

        return loadStepImage(recipe, stepOrder, imageIndex);
    }

}
