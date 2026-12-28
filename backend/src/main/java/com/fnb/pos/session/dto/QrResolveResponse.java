package com.fnb.pos.session.dto;

import com.fnb.pos.session.entity.SessionStatus;

public record QrResolveResponse(
        Long branchId,
        String branchCode,
        String branchName,
        Long tableId,
        String tableCode,
        String tableName,
        boolean sessionOpen,
        String sessionToken,
        SessionStatus sessionStatus
) {
}
