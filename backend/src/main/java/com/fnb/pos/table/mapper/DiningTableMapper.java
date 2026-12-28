package com.fnb.pos.table.mapper;

import com.fnb.pos.table.dto.DiningTableResponse;
import com.fnb.pos.table.entity.DiningTable;
import org.springframework.web.util.UriComponentsBuilder;

public final class DiningTableMapper {

    private DiningTableMapper() {
    }

    public static DiningTableResponse toResponse(DiningTable table, String qrBaseUrl) {
        String qrUrl = UriComponentsBuilder.fromUriString(qrBaseUrl)
                .queryParam("t", table.getQrSecret())
                .build(true)
                .toUriString();

        return new DiningTableResponse(
                table.getId(),
                table.getBranch().getId(),
                table.getBranch().getCode(),
                table.getTableCode(),
                table.getTableName(),
                table.getCapacity(),
                table.getStatus(),
                table.getQrSecret(),
                table.getQrVersion(),
                qrUrl,
                table.isActive(),
                table.getCreatedAt(),
                table.getUpdatedAt()
        );
    }
}
