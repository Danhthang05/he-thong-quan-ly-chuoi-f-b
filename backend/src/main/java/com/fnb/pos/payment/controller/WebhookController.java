package com.fnb.pos.payment.controller;

import com.fnb.pos.common.api.ApiResponse;
import com.fnb.pos.payment.dto.PaymentResponse;
import com.fnb.pos.payment.dto.VietQrWebhookRequest;
import com.fnb.pos.payment.service.PaymentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/webhooks")
@Tag(name = "4. System - Webhooks", description = "Bank / VietQR payment reconciliation webhook")
public class WebhookController {

    private final PaymentService paymentService;

    public WebhookController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PostMapping("/vietqr")
    @Operation(summary = "Idempotent VietQR payment callback (also used for demo simulation)")
    public ApiResponse<PaymentResponse> handleVietQr(@Valid @RequestBody VietQrWebhookRequest request) {
        return ApiResponse.ok("Webhook processed", paymentService.handleVietQrWebhook(request));
    }
}
