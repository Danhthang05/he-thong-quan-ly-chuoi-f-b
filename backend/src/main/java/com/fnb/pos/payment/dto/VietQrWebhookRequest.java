package com.fnb.pos.payment.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

public record VietQrWebhookRequest(
        @NotBlank(message = "paymentReference is required")
        String paymentReference,

        @NotBlank(message = "providerTxId is required")
        String providerTxId,

        @Min(value = 1, message = "paidAmount must be positive")
        long paidAmount
) {
}
