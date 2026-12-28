package com.fnb.pos.menu.service;

import com.fnb.pos.common.exception.ConflictException;
import com.fnb.pos.common.exception.ResourceNotFoundException;
import com.fnb.pos.menu.dto.CategoryResponse;
import com.fnb.pos.menu.dto.CreateCategoryRequest;
import com.fnb.pos.menu.dto.UpdateCategoryRequest;
import com.fnb.pos.menu.entity.Category;
import com.fnb.pos.menu.mapper.MenuMapper;
import com.fnb.pos.menu.repository.CategoryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;

    public CategoryService(CategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    @Transactional
    public CategoryResponse create(CreateCategoryRequest request) {
        String slug = normalizeSlug(request.slug());
        if (categoryRepository.existsBySlugIgnoreCase(slug)) {
            throw new ConflictException("Category slug already exists: " + slug);
        }

        Category category = new Category(
                request.name().trim(),
                slug,
                trimOrNull(request.description()),
                request.sortOrder() == null ? 0 : request.sortOrder()
        );
        return MenuMapper.toCategoryResponse(categoryRepository.save(category));
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> list(boolean activeOnly) {
        List<Category> categories = activeOnly
                ? categoryRepository.findByActiveTrueOrderBySortOrderAscIdAsc()
                : categoryRepository.findAllByOrderBySortOrderAscIdAsc();
        return categories.stream().map(MenuMapper::toCategoryResponse).toList();
    }

    @Transactional(readOnly = true)
    public CategoryResponse getById(Long id) {
        return MenuMapper.toCategoryResponse(getEntityById(id));
    }

    @Transactional(readOnly = true)
    public Category getEntityById(Long id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + id));
    }

    @Transactional
    public CategoryResponse update(Long id, UpdateCategoryRequest request) {
        Category category = getEntityById(id);
        String slug = normalizeSlug(request.slug());
        if (categoryRepository.existsBySlugIgnoreCaseAndIdNot(slug, id)) {
            throw new ConflictException("Category slug already exists: " + slug);
        }

        category.setName(request.name().trim());
        category.setSlug(slug);
        category.setDescription(trimOrNull(request.description()));
        category.setSortOrder(request.sortOrder());
        category.setActive(request.active());

        return MenuMapper.toCategoryResponse(categoryRepository.save(category));
    }

    @Transactional
    public CategoryResponse deactivate(Long id) {
        Category category = getEntityById(id);
        category.setActive(false);
        return MenuMapper.toCategoryResponse(categoryRepository.save(category));
    }

    private String normalizeSlug(String slug) {
        return slug.trim().toLowerCase(Locale.ROOT);
    }

    private String trimOrNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
