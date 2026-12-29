package com.fnb.pos.session.controller;

import com.fnb.pos.common.api.ApiResponse;
import com.fnb.pos.session.dto.OpenSessionRequest;
import com.fnb.pos.session.dto.SessionResponse;
import com.fnb.pos.session.service.TableSessionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "2. Staff - Table Sessions", description = "Open/close dining sessions and manage dynamic session tokens")
public class TableSessionController {

    private final TableSessionService sessionService;

    public TableSessionController(TableSessionService sessionService) {
        this.sessionService = sessionService;
    }

    @PostMapping("/tables/{tableId}/sessions")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'BRANCH_MANAGER', 'CASHIER')")
    @Operation(summary = "Open a new dining session for a table (generates dynamic sessionToken)")
    public ResponseEntity<ApiResponse<SessionResponse>> openSession(
            @PathVariable Long tableId,
            @Valid @RequestBody OpenSessionRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Table session opened", sessionService.openSession(tableId, request.guestCount())));
    }

    @GetMapping("/branches/{branchId}/sessions/active")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'BRANCH_MANAGER', 'CASHIER')")
    @Operation(summary = "List active (OPEN / PENDING_PAYMENT) sessions for a branch")
    public ApiResponse<List<SessionResponse>> listActive(@PathVariable Long branchId) {
        return ApiResponse.ok(sessionService.listActiveByBranch(branchId));
    }

    @GetMapping("/sessions/{sessionId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'BRANCH_MANAGER', 'CASHIER')")
    @Operation(summary = "Get session details with all order rounds")
    public ApiResponse<SessionResponse> getById(@PathVariable Long sessionId) {
        return ApiResponse.ok(sessionService.getById(sessionId));
    }

    @PostMapping("/sessions/{sessionId}/cancel")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'BRANCH_MANAGER', 'CASHIER')")
    @Operation(summary = "Cancel an unpaid session and release the table")
    public ApiResponse<SessionResponse> cancel(@PathVariable Long sessionId) {
        return ApiResponse.ok("Session cancelled", sessionService.cancelSession(sessionId));
    }
}
