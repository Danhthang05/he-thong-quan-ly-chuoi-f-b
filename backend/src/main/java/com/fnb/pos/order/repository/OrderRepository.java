package com.fnb.pos.order.repository;

import com.fnb.pos.order.entity.Order;
import com.fnb.pos.order.entity.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {

    @Query("""
            SELECT DISTINCT o FROM Order o
            JOIN FETCH o.session s
            JOIN FETCH s.table t
            LEFT JOIN FETCH o.items i
            WHERE o.idempotencyKey = :key
            """)
    Optional<Order> findByIdempotencyKeyWithItems(@Param("key") String key);

    @Query("""
            SELECT DISTINCT o FROM Order o
            JOIN FETCH o.session s
            JOIN FETCH s.table t
            LEFT JOIN FETCH o.items i
            WHERE o.id = :id
            """)
    Optional<Order> findByIdWithItems(@Param("id") Long id);

    @Query("""
            SELECT DISTINCT o FROM Order o
            JOIN FETCH o.session s
            JOIN FETCH s.table t
            LEFT JOIN FETCH o.items i
            WHERE o.session.id = :sessionId
            ORDER BY o.createdAt ASC
            """)
    List<Order> findBySessionIdWithItems(@Param("sessionId") Long sessionId);

    @Query("""
            SELECT DISTINCT o FROM Order o
            JOIN FETCH o.session s
            JOIN FETCH s.table t
            LEFT JOIN FETCH o.items i
            WHERE o.branch.id = :branchId
              AND o.status IN :statuses
            ORDER BY o.createdAt ASC
            """)
    List<Order> findByBranchIdAndStatusesWithItems(
            @Param("branchId") Long branchId,
            @Param("statuses") Collection<OrderStatus> statuses
    );
}
