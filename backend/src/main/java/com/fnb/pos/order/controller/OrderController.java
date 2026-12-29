package com.fnb.pos.order.controller;

import com.fnb.pos.common.api.ApiResponse;
import com.fnb.pos.order.dto.OrderResponse;
import com.fnb.pos.order.dto.UpdateOrderStatusRequest;
import com.fnb.pos.order.service.OrderService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "2. Staff - Orders & KDS", description = "Kitchen Display System and staff order management")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @GetMapping("/branches/{branchId}/kitchen/orders")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'BRANCH_MANAGER', 'CASHIER', 'KITCHEN_STAFF')")
    @Operation(summary = "List active KDS orders for a branch")
    public ApiResponse<List<OrderResponse>> listKitchenOrders(
            @PathVariable Long branchId,
            @RequestParam(defaultValue = "false") boolean includeDone
    ) {
        return ApiResponse.ok(orderService.listKitchenOrders(branchId, includeDone));
    }

    @PatchMapping("/orders/{orderId}/status")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'BRANCH_MANAGER', 'CASHIER', 'KITCHEN_STAFF')")
    @Operation(summary = "Update order status (broadcasts real-time update to KDS, Cashier, and Customer)")
    public ApiResponse<OrderResponse> updateOrderStatus(
            @PathVariable Long orderId,
            @Valid @RequestBody UpdateOrderStatusRequest request
    ) {
        return ApiResponse.ok("Order status updated", orderService.updateOrderStatus(orderId, request.status()));
    }

    @PatchMapping("/order-items/{itemId}/status")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'BRANCH_MANAGER', 'CASHIER', 'KITCHEN_STAFF')")
    @Operation(summary = "Update single order item status (auto-derives parent order status)")
    public ApiResponse<OrderResponse> updateOrderItemStatus(
            @PathVariable Long itemId,
            @Valid @RequestBody UpdateOrderStatusRequest request
    ) {
        return ApiResponse.ok("Order item status updated", orderService.updateOrderItemStatus(itemId, request.status()));
    }
}
