package com.fnb.pos.session.controller;

import com.fnb.pos.branch.dto.BranchResponse;
import com.fnb.pos.branch.service.BranchService;
import com.fnb.pos.common.api.ApiResponse;
import com.fnb.pos.menu.dto.BranchMenuItemResponse;
import com.fnb.pos.menu.service.BranchMenuService;
import com.fnb.pos.order.dto.OrderResponse;
import com.fnb.pos.order.dto.PlaceOrderRequest;
import com.fnb.pos.order.service.OrderService;
import com.fnb.pos.payment.dto.PaymentResponse;
import com.fnb.pos.payment.service.PaymentService;
import com.fnb.pos.session.dto.QrResolveResponse;
import com.fnb.pos.session.dto.SessionResponse;
import com.fnb.pos.session.entity.TableSession;
import com.fnb.pos.session.service.TableSessionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/public")
@Tag(name = "1. Customer - QR Ordering", description = "Public customer mobile QR endpoints (no login required)")
public class PublicQrController {

    private final TableSessionService sessionService;
    private final BranchMenuService branchMenuService;
    private final OrderService orderService;
    private final PaymentService paymentService;
    private final BranchService branchService;

    public PublicQrController(
            TableSessionService sessionService,
            BranchMenuService branchMenuService,
            OrderService orderService,
            PaymentService paymentService,
            BranchService branchService
    ) {
        this.sessionService = sessionService;
        this.branchMenuService = branchMenuService;
        this.orderService = orderService;
        this.paymentService = paymentService;
        this.branchService = branchService;
    }

    @GetMapping("/branches")
    @Operation(summary = "List active branches for public registration and branch selection")
    public ApiResponse<List<BranchResponse>> listActiveBranches() {
        var page = branchService.list(true, PageRequest.of(0, 100, Sort.by(Sort.Direction.ASC, "id")));
        return ApiResponse.ok(page.items());
    }

    @GetMapping("/qr/{qrSecret}")
    @Operation(summary = "Resolve printed table QR secret and return active sessionToken if table is open")
    public ApiResponse<QrResolveResponse> resolveQr(@PathVariable String qrSecret) {
        return ApiResponse.ok(sessionService.resolveQr(qrSecret));
    }

    @GetMapping("/sessions/{sessionToken}")
    @Operation(summary = "Get current dining session and all placed orders by sessionToken")
    public ApiResponse<SessionResponse> getSession(@PathVariable String sessionToken) {
        return ApiResponse.ok(sessionService.getByToken(sessionToken));
    }

    @GetMapping("/sessions/{sessionToken}/menu")
    @Operation(summary = "Get available branch menu for the customer's dining session")
    public ApiResponse<List<BranchMenuItemResponse>> getMenu(@PathVariable String sessionToken) {
        TableSession session = sessionService.getEntityByToken(sessionToken);
        return ApiResponse.ok(branchMenuService.getEffectiveMenu(session.getBranch().getId(), null, true));
    }

    @PostMapping("/sessions/{sessionToken}/orders")
    @Operation(summary = "Place an order round for the session (idempotent, real-time push to KDS)")
    public ResponseEntity<ApiResponse<OrderResponse>> placeOrder(
            @PathVariable String sessionToken,
            @Valid @RequestBody PlaceOrderRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Order placed successfully", orderService.placeOrderBySessionToken(sessionToken, request)));
    }

    @PostMapping("/sessions/{sessionToken}/request-payment")
    @Operation(summary = "Request VietQR payment from customer mobile screen")
    public ApiResponse<PaymentResponse> requestPayment(@PathVariable String sessionToken) {
        return ApiResponse.ok("VietQR payment generated", paymentService.requestPaymentBySessionToken(sessionToken));
    }

    @PostMapping("/sessions/{sessionToken}/call-staff")
    @Operation(summary = "Notify branch cashier/waiter that the table requests assistance")
    public ApiResponse<String> callStaff(
            @PathVariable String sessionToken,
            @RequestBody(required = false) CallStaffRequest request
    ) {
        sessionService.callStaff(sessionToken, request != null ? request.reason() : null);
        return ApiResponse.ok("Đã gửi yêu cầu gọi nhân viên", "OK");
    }

    public record CallStaffRequest(String reason) {
    }
}
