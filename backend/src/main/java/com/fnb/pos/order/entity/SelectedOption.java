package com.fnb.pos.order.entity;

public record SelectedOption(
        String groupCode,
        String groupName,
        String optionCode,
        String optionLabel,
        long priceDelta
) {
}
