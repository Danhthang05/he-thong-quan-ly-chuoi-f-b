package com.fnb.pos.report.dto;

import java.time.LocalDate;

public record DailyRevenuePoint(
        LocalDate date,
        long totalRevenue,
        long orderCount
) {
}
