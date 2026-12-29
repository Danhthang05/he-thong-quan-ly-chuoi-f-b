package com.fnb.pos.report.dto;

import java.time.LocalDate;

public record RevenueSummaryResponse(
        Long branchId,
        LocalDate fromDate,
        LocalDate toDate,
        long totalRevenue,
        long paidPaymentsCount,
        long averageBillValue,
        long cashRevenue,
        long vietqrRevenue
) {
}
