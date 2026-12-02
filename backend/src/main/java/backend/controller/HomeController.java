package backend.controller;

import java.util.List;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import backend.dto.PreparableRecipesResponse;
import backend.dto.RecipeSummaryResponse;
import backend.service.HomeRecipeService;

@RestController
@RequestMapping("/api/home")
public class HomeController {

    private final HomeRecipeService homeRecipeService;

    public HomeController(HomeRecipeService homeRecipeService) {
        this.homeRecipeService = homeRecipeService;
    }

    @GetMapping("/latest")
    public List<RecipeSummaryResponse> latest() {
        return homeRecipeService.getLatest();
    }

    @GetMapping("/popular")
    public List<RecipeSummaryResponse> popular() {
        return homeRecipeService.getPopular();
    }

    @GetMapping("/preparable")
    public PreparableRecipesResponse preparable(Authentication authentication) {
        boolean administrator = authentication.getAuthorities().stream()
                .anyMatch(authority -> "ROLE_ADMIN".equals(authority.getAuthority()));
        return homeRecipeService.getPreparable(administrator);
    }
}
