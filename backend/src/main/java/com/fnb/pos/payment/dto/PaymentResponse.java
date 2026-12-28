package com.fnb.pos.payment.dto;

import com.fnb.pos.payment.entity.PaymentMethod;
import com.fnb.pos.payment.entity.PaymentStatus;

import java.time.Instant;

public record PaymentResponse(
        Long id,
        Long sessionId,
        Long branchId,
        String tableCode,
        String tableName,
        String paymentReference,
        PaymentMethod paymentMethod,
        long expectedAmount,
        long paidAmount,
        PaymentStatus status,
        String providerTxId,
        String vietqrImageUrl,
        String bankName,
        String accountNo,
        String accountName,
        Instant paidAt,
        Instant createdAt
) {
}
