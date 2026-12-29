package com.fnb.pos.report.controller;

import com.fnb.pos.common.api.ApiResponse;
import com.fnb.pos.report.dto.DailyRevenuePoint;
import com.fnb.pos.report.dto.RevenueSummaryResponse;
import com.fnb.pos.report.dto.TopSellingItemResponse;
import com.fnb.pos.report.service.ReportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/reports")
@PreAuthorize("hasAnyRole('SUPER_ADMIN', 'BRANCH_MANAGER')")
@Tag(name = "3. Admin - Reports", description = "Revenue summary, daily trend, and top-selling items")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping("/revenue-summary")
    @Operation(summary = "Get total revenue summary by branch and date range")
    public ApiResponse<RevenueSummaryResponse> revenueSummary(
            @RequestParam(required = false) Long branchId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to
    ) {
        return ApiResponse.ok(reportService.getRevenueSummary(branchId, from, to));
    }

    @GetMapping("/daily-revenue")
    @Operation(summary = "Get daily revenue series for charts")
    public ApiResponse<List<DailyRevenuePoint>> dailyRevenue(
            @RequestParam(required = false) Long branchId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to
    ) {
        return ApiResponse.ok(reportService.getDailyRevenue(branchId, from, to));
    }

    @GetMapping("/top-items")
    @Operation(summary = "Get top-selling menu items by quantity and revenue")
    public ApiResponse<List<TopSellingItemResponse>> topItems(
            @RequestParam(required = false) Long branchId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "10") int limit
    ) {
        return ApiResponse.ok(reportService.getTopSellingItems(branchId, from, to, limit));
    }
}
