package com.fnb.pos.session.repository;

import com.fnb.pos.session.entity.SessionStatus;
import com.fnb.pos.session.entity.TableSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface TableSessionRepository extends JpaRepository<TableSession, Long> {

    @Query("""
            SELECT s FROM TableSession s
            JOIN FETCH s.table t
            JOIN FETCH s.branch b
            WHERE s.id = :id
            """)
    Optional<TableSession> findByIdWithTableAndBranch(@Param("id") Long id);

    @Query("""
            SELECT s FROM TableSession s
            JOIN FETCH s.table t
            JOIN FETCH s.branch b
            WHERE s.sessionToken = :token
            """)
    Optional<TableSession> findBySessionTokenWithTableAndBranch(@Param("token") String token);

    @Query("""
            SELECT s FROM TableSession s
            JOIN FETCH s.table t
            JOIN FETCH s.branch b
            WHERE t.id = :tableId AND s.status IN :statuses
            """)
    Optional<TableSession> findActiveByTableId(
            @Param("tableId") Long tableId,
            @Param("statuses") Collection<SessionStatus> statuses
    );

    @Query("""
            SELECT s FROM TableSession s
            JOIN FETCH s.table t
            JOIN FETCH s.branch b
            WHERE b.id = :branchId AND s.status IN :statuses
            ORDER BY s.openedAt DESC
            """)
    List<TableSession> findActiveByBranchId(
            @Param("branchId") Long branchId,
            @Param("statuses") Collection<SessionStatus> statuses
    );
}
