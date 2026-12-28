package com.fnb.pos.menu.repository;

import com.fnb.pos.menu.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CategoryRepository extends JpaRepository<Category, Long> {

    boolean existsBySlugIgnoreCase(String slug);

    boolean existsBySlugIgnoreCaseAndIdNot(String slug, Long id);

    List<Category> findAllByOrderBySortOrderAscIdAsc();

    List<Category> findByActiveTrueOrderBySortOrderAscIdAsc();
}
