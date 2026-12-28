package com.fnb.pos.order.repository;

import com.fnb.pos.order.entity.OrderItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {

    @Query("""
            SELECT i FROM OrderItem i
            JOIN FETCH i.order o
            JOIN FETCH o.session s
            JOIN FETCH s.table t
            WHERE i.id = :id
            """)
    Optional<OrderItem> findByIdWithOrder(@Param("id") Long id);
}
