package backend.util;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.Set;

import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

public class PageParamsTest {

    private static final Set<String> ALLOWED = Set.of("name", "category.name");

    @Test
    public void usesAllowedSortAndDirection() {
        Pageable pageable = PageParams.of(2, 20, "category.name", "desc", ALLOWED, "name");

        assertEquals(2, pageable.getPageNumber());
        assertEquals(20, pageable.getPageSize());
        assertEquals(Sort.Direction.DESC, pageable.getSort().getOrderFor("category.name").getDirection());
    }

    @Test
    public void unknownSortFieldFallsBackToDefault() {
        Pageable pageable = PageParams.of(0, 10, "passwordHash", "asc", ALLOWED, "name");

        assertEquals(Sort.Direction.ASC, pageable.getSort().getOrderFor("name").getDirection());
    }

    @Test
    public void limitsPageAndSize() {
        Pageable pageable = PageParams.of(-5, 5000, "name", "asc", ALLOWED, "name");

        assertEquals(0, pageable.getPageNumber());
        assertEquals(100, pageable.getPageSize());
    }
}
