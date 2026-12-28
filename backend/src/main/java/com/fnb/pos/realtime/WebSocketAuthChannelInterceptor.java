package com.fnb.pos.realtime;

import com.fnb.pos.auth.security.AuthenticatedUser;
import com.fnb.pos.auth.security.JwtService;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessagingException;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Component;

import java.security.Principal;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class WebSocketAuthChannelInterceptor implements ChannelInterceptor {

    private static final Pattern BRANCH_TOPIC = Pattern.compile("^/topic/branch/(\\d+)/(kitchen|cashier)$");

    private final JwtService jwtService;

    public WebSocketAuthChannelInterceptor(JwtService jwtService) {
        this.jwtService = jwtService;
    }

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null) {
            return message;
        }

        if (StompCommand.CONNECT.equals(accessor.getCommand())) {
            String authHeader = accessor.getFirstNativeHeader("Authorization");
            if (authHeader != null && authHeader.startsWith("Bearer ")) {
                String token = authHeader.substring(7).trim();
                try {
                    AuthenticatedUser user = jwtService.parseToken(token);
                    accessor.setUser(new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities()));
                } catch (Exception ex) {
                    throw new MessagingException("Invalid WebSocket JWT token");
                }
            }
        } else if (StompCommand.SUBSCRIBE.equals(accessor.getCommand())) {
            String destination = accessor.getDestination();
            if (destination != null) {
                Matcher matcher = BRANCH_TOPIC.matcher(destination);
                if (matcher.matches()) {
                    Long targetBranchId = Long.parseLong(matcher.group(1));
                    Principal principal = accessor.getUser();
                    if (!(principal instanceof UsernamePasswordAuthenticationToken auth)
                            || !(auth.getPrincipal() instanceof AuthenticatedUser user)) {
                        throw new MessagingException("Authentication required to subscribe to branch topic");
                    }
                    if (!user.hasBranchAccess(targetBranchId)) {
                        throw new MessagingException("Access denied for branch topic " + targetBranchId);
                    }
                }
            }
        }

        return message;
    }
}
