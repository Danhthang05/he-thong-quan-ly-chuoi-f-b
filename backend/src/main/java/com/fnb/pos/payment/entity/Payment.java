package com.fnb.pos.payment.entity;

import com.fnb.pos.branch.entity.Branch;
import com.fnb.pos.common.entity.BaseAuditableEntity;
import com.fnb.pos.session.entity.TableSession;
import com.fnb.pos.user.entity.User;
import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "payments")
public class Payment extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "session_id", nullable = false)
    private TableSession session;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "branch_id", nullable = false)
    private Branch branch;

    @Column(name = "payment_reference", nullable = false, unique = true, length = 64)
    private String paymentReference;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_method", nullable = false, length = 24)
    private PaymentMethod paymentMethod;

    @Column(name = "expected_amount", nullable = false)
    private long expectedAmount;

    @Column(name = "paid_amount", nullable = false)
    private long paidAmount;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 24)
    private PaymentStatus status = PaymentStatus.PENDING;

    @Column(name = "provider_tx_id", unique = true, length = 128)
    private String providerTxId;

    @Column(name = "vietqr_payload")
    private String vietqrPayload;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "confirmed_by")
    private User confirmedBy;

    @Column(name = "paid_at")
    private Instant paidAt;

    public Payment() {
    }

    public Payment(
            TableSession session,
            Branch branch,
            String paymentReference,
            PaymentMethod paymentMethod,
            long expectedAmount,
            String vietqrPayload
    ) {
        this.session = session;
        this.branch = branch;
        this.paymentReference = paymentReference;
        this.paymentMethod = paymentMethod;
        this.expectedAmount = expectedAmount;
        this.paidAmount = 0L;
        this.status = PaymentStatus.PENDING;
        this.vietqrPayload = vietqrPayload;
    }

    public Long getId() {
        return id;
    }

    public TableSession getSession() {
        return session;
    }

    public Branch getBranch() {
        return branch;
    }

    public String getPaymentReference() {
        return paymentReference;
    }

    public PaymentMethod getPaymentMethod() {
        return paymentMethod;
    }

    public long getExpectedAmount() {
        return expectedAmount;
    }

    public long getPaidAmount() {
        return paidAmount;
    }

    public void setPaidAmount(long paidAmount) {
        this.paidAmount = paidAmount;
    }

    public PaymentStatus getStatus() {
        return status;
    }

    public void setStatus(PaymentStatus status) {
        this.status = status;
    }

    public String getProviderTxId() {
        return providerTxId;
    }

    public void setProviderTxId(String providerTxId) {
        this.providerTxId = providerTxId;
    }

    public String getVietqrPayload() {
        return vietqrPayload;
    }

    public User getConfirmedBy() {
        return confirmedBy;
    }

    public void setConfirmedBy(User confirmedBy) {
        this.confirmedBy = confirmedBy;
    }

    public Instant getPaidAt() {
        return paidAt;
    }

    public void setPaidAt(Instant paidAt) {
        this.paidAt = paidAt;
    }
}
