package com.fnb.pos.realtime;

import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;

@Component
public class WebSocketEventPublisher {

    private final SimpMessagingTemplate messagingTemplate;

    public WebSocketEventPublisher(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    public void publishToKitchen(Long branchId, String type, Object payload) {
        RealtimeEvent event = RealtimeEvent.of(type, branchId, null, payload);
        messagingTemplate.convertAndSend("/topic/branch/" + branchId + "/kitchen", event);
    }

    public void publishToCashier(Long branchId, String type, Object payload) {
        RealtimeEvent event = RealtimeEvent.of(type, branchId, null, payload);
        messagingTemplate.convertAndSend("/topic/branch/" + branchId + "/cashier", event);
    }

    public void publishToSession(Long branchId, String sessionToken, String type, Object payload) {
        if (sessionToken == null || sessionToken.isBlank()) {
            return;
        }
        RealtimeEvent event = RealtimeEvent.of(type, branchId, sessionToken, payload);
        messagingTemplate.convertAndSend("/topic/session/" + sessionToken, event);
    }

    public void publishOrderEvent(Long branchId, String sessionToken, String type, Object payload) {
        publishToKitchen(branchId, type, payload);
        publishToCashier(branchId, type, payload);
        publishToSession(branchId, sessionToken, type, payload);
    }
}
