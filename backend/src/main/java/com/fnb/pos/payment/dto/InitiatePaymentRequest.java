package com.fnb.pos.payment.dto;

import com.fnb.pos.payment.entity.PaymentMethod;
import jakarta.validation.constraints.NotNull;

public record InitiatePaymentRequest(
        @NotNull(message = "paymentMethod is required")
        PaymentMethod paymentMethod
) {
}
