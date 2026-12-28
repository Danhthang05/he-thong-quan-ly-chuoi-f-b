package com.fnb.pos.menu.repository;

import com.fnb.pos.menu.entity.MenuItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface MenuItemRepository extends JpaRepository<MenuItem, Long> {

    boolean existsBySkuIgnoreCase(String sku);

    boolean existsBySkuIgnoreCaseAndIdNot(String sku, Long id);

    @Query("""
            SELECT m FROM MenuItem m
            JOIN FETCH m.category c
            WHERE m.id = :id
            """)
    Optional<MenuItem> findByIdWithCategory(@Param("id") Long id);

    @Query("""
            SELECT m FROM MenuItem m
            JOIN FETCH m.category c
            WHERE (:categoryId IS NULL OR c.id = :categoryId)
              AND (:availableOnly = FALSE OR m.available = TRUE)
            ORDER BY c.sortOrder ASC, m.sortOrder ASC, m.id ASC
            """)
    List<MenuItem> findAllWithCategory(
            @Param("categoryId") Long categoryId,
            @Param("availableOnly") boolean availableOnly
    );
}
