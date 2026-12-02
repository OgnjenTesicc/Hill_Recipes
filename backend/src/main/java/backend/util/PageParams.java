package backend.util;

import java.util.Set;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

/**
 * Builds a safe Pageable from request parameters: size is limited and only
 * whitelisted fields can be used for sorting.
 */
public final class PageParams {

    private static final int MAX_SIZE = 100;

    private PageParams() {
    }

    public static Pageable of(int page, int size, String sort, String dir, Set<String> allowedSorts,
            String defaultSort) {

        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), MAX_SIZE);
        String field = allowedSorts.contains(sort) ? sort : defaultSort;
        Sort.Direction direction = "desc".equalsIgnoreCase(dir) ? Sort.Direction.DESC : Sort.Direction.ASC;

        return PageRequest.of(safePage, safeSize, Sort.by(direction, field));
    }
}
