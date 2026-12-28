package com.fnb.pos.realtime;

import java.time.Instant;

public record RealtimeEvent(
        String type,
        Long branchId,
        String sessionToken,
        Object payload,
        Instant timestamp
) {
    public static RealtimeEvent of(String type, Long branchId, String sessionToken, Object payload) {
        return new RealtimeEvent(type, branchId, sessionToken, payload, Instant.now());
    }
}
