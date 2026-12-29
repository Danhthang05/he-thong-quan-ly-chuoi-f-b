package com.fnb.pos.payment.controller;

import com.fnb.pos.common.api.ApiResponse;
import com.fnb.pos.payment.dto.InitiatePaymentRequest;
import com.fnb.pos.payment.dto.PaymentResponse;
import com.fnb.pos.payment.service.PaymentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "2. Staff - Payments", description = "Cash & VietQR checkout")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PostMapping("/sessions/{sessionId}/payments")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'BRANCH_MANAGER', 'CASHIER')")
    @Operation(summary = "Initiate CASH or VIETQR payment for an active session")
    public ApiResponse<PaymentResponse> initiate(
            @PathVariable Long sessionId,
            @Valid @RequestBody InitiatePaymentRequest request
    ) {
        return ApiResponse.ok("Payment initiated", paymentService.initiateForSession(sessionId, request.paymentMethod()));
    }

    @PostMapping("/payments/{paymentId}/confirm-cash")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'BRANCH_MANAGER', 'CASHIER')")
    @Operation(summary = "Confirm cash payment, close session, and release table")
    public ApiResponse<PaymentResponse> confirmCash(@PathVariable Long paymentId) {
        return ApiResponse.ok("Cash payment confirmed", paymentService.confirmCashPayment(paymentId));
    }
}
