package com.fnb.pos.report.dto;

public record TopSellingItemResponse(
        Long menuItemId,
        String itemName,
        long totalQuantity,
        long totalRevenue
) {
}
