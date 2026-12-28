package com.fnb.pos.payment.repository;

import com.fnb.pos.payment.entity.Payment;
import com.fnb.pos.payment.entity.PaymentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    @Query("""
            SELECT p FROM Payment p
            JOIN FETCH p.session s
            JOIN FETCH s.table t
            JOIN FETCH p.branch b
            WHERE p.id = :id
            """)
    Optional<Payment> findByIdWithDetails(@Param("id") Long id);

    @Query("""
            SELECT p FROM Payment p
            JOIN FETCH p.session s
            JOIN FETCH s.table t
            JOIN FETCH p.branch b
            WHERE p.paymentReference = :reference
            """)
    Optional<Payment> findByPaymentReferenceWithDetails(@Param("reference") String reference);

    @Query("""
            SELECT p FROM Payment p
            JOIN FETCH p.session s
            JOIN FETCH s.table t
            JOIN FETCH p.branch b
            WHERE p.providerTxId = :txId
            """)
    Optional<Payment> findByProviderTxIdWithDetails(@Param("txId") String txId);

    Optional<Payment> findFirstBySessionIdAndStatusOrderByCreatedAtDesc(Long sessionId, PaymentStatus status);
}
