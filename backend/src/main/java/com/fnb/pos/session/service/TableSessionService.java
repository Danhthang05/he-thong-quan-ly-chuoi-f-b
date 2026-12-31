package com.fnb.pos.session.service;

import com.fnb.pos.auth.security.AuthenticatedUser;
import com.fnb.pos.auth.security.SecurityUtils;
import com.fnb.pos.common.exception.ConflictException;
import com.fnb.pos.common.exception.ResourceNotFoundException;
import com.fnb.pos.order.dto.OrderResponse;
import com.fnb.pos.order.entity.OrderStatus;
import com.fnb.pos.order.service.OrderService;
import com.fnb.pos.realtime.WebSocketEventPublisher;
import com.fnb.pos.session.dto.QrResolveResponse;
import com.fnb.pos.session.dto.SessionResponse;
import com.fnb.pos.session.entity.SessionStatus;
import com.fnb.pos.session.entity.TableSession;
import com.fnb.pos.session.repository.TableSessionRepository;
import com.fnb.pos.table.entity.DiningTable;
import com.fnb.pos.table.entity.TableStatus;
import com.fnb.pos.table.repository.DiningTableRepository;
import com.fnb.pos.user.entity.User;
import com.fnb.pos.user.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.List;

@Service
public class TableSessionService {

    public static final List<SessionStatus> ACTIVE_STATUSES = List.of(SessionStatus.OPEN, SessionStatus.PENDING_PAYMENT);
    private static final int TOKEN_BYTES = 24;
    private final SecureRandom secureRandom = new SecureRandom();

    private final TableSessionRepository sessionRepository;
    private final DiningTableRepository tableRepository;
    private final UserRepository userRepository;
    private final OrderService orderService;
    private final WebSocketEventPublisher eventPublisher;
    private final long sessionTtlHours;

    public TableSessionService(
            TableSessionRepository sessionRepository,
            DiningTableRepository tableRepository,
            UserRepository userRepository,
            OrderService orderService,
            WebSocketEventPublisher eventPublisher,
            @Value("${app.session.ttl-hours:4}") long sessionTtlHours
    ) {
        this.sessionRepository = sessionRepository;
        this.tableRepository = tableRepository;
        this.userRepository = userRepository;
        this.orderService = orderService;
        this.eventPublisher = eventPublisher;
        this.sessionTtlHours = sessionTtlHours;
    }

    @Transactional
    public SessionResponse openSession(Long tableId, int guestCount) {
        DiningTable table = tableRepository.findById(tableId)
                .orElseThrow(() -> new ResourceNotFoundException("Dining table not found with id: " + tableId));

        AuthenticatedUser current = SecurityUtils.getCurrentUser();
        SecurityUtils.requireBranchAccess(current, table.getBranch().getId());

        if (!table.isActive()) {
            throw new ConflictException("Dining table is inactive and cannot be opened");
        }
        if (sessionRepository.findActiveByTableId(tableId, ACTIVE_STATUSES).isPresent()) {
            throw new ConflictException("Table already has an active session");
        }

        User openedBy = userRepository.findById(current.getId()).orElse(null);
        Instant now = Instant.now();
        TableSession session = new TableSession(
                table,
                table.getBranch(),
                generateSessionToken(),
                openedBy,
                guestCount,
                now,
                now.plus(sessionTtlHours, ChronoUnit.HOURS)
        );
        table.setStatus(TableStatus.OCCUPIED);
        tableRepository.save(table);

        TableSession saved = sessionRepository.save(session);
        SessionResponse response = toResponse(saved, List.of());
        eventPublisher.publishToCashier(table.getBranch().getId(), "SESSION_OPENED", response);
        return response;
    }

    @Transactional(readOnly = true)
    public List<SessionResponse> listActiveByBranch(Long branchId) {
        AuthenticatedUser current = SecurityUtils.getCurrentUser();
        SecurityUtils.requireBranchAccess(current, branchId);
        return sessionRepository.findActiveByBranchId(branchId, ACTIVE_STATUSES).stream()
                .map(s -> toResponse(s, orderService.listOrdersBySessionId(s.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public SessionResponse getById(Long sessionId) {
        TableSession session = sessionRepository.findByIdWithTableAndBranch(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Table session not found: " + sessionId));
        AuthenticatedUser current = SecurityUtils.getCurrentUser();
        SecurityUtils.requireBranchAccess(current, session.getBranch().getId());
        return toResponse(session, orderService.listOrdersBySessionId(session.getId()));
    }

    @Transactional(readOnly = true)
    public TableSession getEntityByToken(String sessionToken) {
        return sessionRepository.findBySessionTokenWithTableAndBranch(sessionToken)
                .orElseThrow(() -> new ResourceNotFoundException("Invalid session token"));
    }

    @Transactional(readOnly = true)
    public SessionResponse getByToken(String sessionToken) {
        TableSession session = getEntityByToken(sessionToken);
        return toResponse(session, orderService.listOrdersBySessionId(session.getId()));
    }

    @Transactional
    public QrResolveResponse resolveQr(String qrSecret) {
        DiningTable table;
        if ("demo".equalsIgnoreCase(qrSecret)) {
            table = tableRepository.findAll().stream()
                    .filter(DiningTable::isActive)
                    .sorted(java.util.Comparator.comparing(DiningTable::getId))
                    .findFirst()
                    .orElseThrow(() -> new ResourceNotFoundException("No active dining table found"));
        } else {
            table = tableRepository.findByQrSecret(qrSecret)
                    .orElseThrow(() -> new ResourceNotFoundException("Invalid or rotated table QR code"));
        }

        if (!table.isActive()) {
            throw new ConflictException("This dining table is currently inactive");
        }

        var activeOpt = sessionRepository.findActiveByTableId(table.getId(), ACTIVE_STATUSES);
        if (activeOpt.isPresent()) {
            TableSession s = activeOpt.get();
            if (!s.isExpired()) {
                return new QrResolveResponse(
                        table.getBranch().getId(),
                        table.getBranch().getCode(),
                        table.getBranch().getName(),
                        table.getId(),
                        table.getTableCode(),
                        table.getTableName(),
                        true,
                        s.getSessionToken(),
                        s.getStatus()
                );
            }
            // Expire stale session so the guest gets a fresh one immediately
            s.setStatus(SessionStatus.CANCELLED);
            s.setClosedAt(Instant.now());
            sessionRepository.saveAndFlush(s);
        }

        // Auto-open a dining session on QR scan so guests can order immediately
        Instant now = Instant.now();
        TableSession autoSession = new TableSession(
                table,
                table.getBranch(),
                generateSessionToken(),
                null,
                Math.min(2, Math.max(1, table.getCapacity())),
                now,
                now.plus(sessionTtlHours, ChronoUnit.HOURS)
        );
        table.setStatus(TableStatus.OCCUPIED);
        tableRepository.save(table);
        TableSession saved = sessionRepository.save(autoSession);

        SessionResponse opened = toResponse(saved, List.of());
        eventPublisher.publishToCashier(table.getBranch().getId(), "SESSION_OPENED", opened);

        return new QrResolveResponse(
                table.getBranch().getId(),
                table.getBranch().getCode(),
                table.getBranch().getName(),
                table.getId(),
                table.getTableCode(),
                table.getTableName(),
                true,
                saved.getSessionToken(),
                saved.getStatus()
        );
    }

    @Transactional(readOnly = true)
    public void callStaff(String sessionToken, String reason) {
        TableSession session = getEntityByToken(sessionToken);
        String safeReason = (reason == null || reason.isBlank())
                ? "Khách cần hỗ trợ tại bàn"
                : reason.trim();
        java.util.Map<String, Object> payload = new java.util.LinkedHashMap<>();
        payload.put("sessionId", session.getId());
        payload.put("sessionToken", session.getSessionToken());
        payload.put("tableId", session.getTable().getId());
        payload.put("tableCode", session.getTable().getTableCode());
        payload.put("tableName", session.getTable().getTableName());
        payload.put("reason", safeReason);
        payload.put("requestedAt", Instant.now().toString());
        eventPublisher.publishToCashier(session.getBranch().getId(), "STAFF_CALLED", payload);
    }

    @Transactional
    public SessionResponse cancelSession(Long sessionId) {
        TableSession session = sessionRepository.findByIdWithTableAndBranch(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Table session not found: " + sessionId));
        AuthenticatedUser current = SecurityUtils.getCurrentUser();
        SecurityUtils.requireBranchAccess(current, session.getBranch().getId());

        if (session.getStatus() == SessionStatus.PAID) {
            throw new ConflictException("Cannot cancel an already paid session");
        }
        if (session.getStatus() == SessionStatus.CANCELLED) {
            return toResponse(session, orderService.listOrdersBySessionId(session.getId()));
        }

        session.setStatus(SessionStatus.CANCELLED);
        session.setClosedAt(Instant.now());
        DiningTable table = session.getTable();
        table.setStatus(TableStatus.EMPTY);
        tableRepository.save(table);
        TableSession saved = sessionRepository.save(session);

        SessionResponse response = toResponse(saved, orderService.listOrdersBySessionId(saved.getId()));
        eventPublisher.publishToCashier(saved.getBranch().getId(), "SESSION_CLOSED", response);
        eventPublisher.publishToSession(saved.getBranch().getId(), saved.getSessionToken(), "SESSION_CLOSED", response);
        return response;
    }

    public SessionResponse toResponse(TableSession session, List<OrderResponse> orders) {
        long runningTotal = orders.stream()
                .filter(o -> o.status() != OrderStatus.CANCELLED)
                .mapToLong(OrderResponse::totalAmount)
                .sum();

        return new SessionResponse(
                session.getId(),
                session.getTable().getId(),
                session.getTable().getTableCode(),
                session.getTable().getTableName(),
                session.getBranch().getId(),
                session.getBranch().getCode(),
                session.getBranch().getName(),
                session.getSessionToken(),
                session.getGuestCount(),
                session.getStatus(),
                session.getOpenedAt(),
                session.getExpiresAt(),
                session.getClosedAt(),
                runningTotal,
                orders
        );
    }

    private String generateSessionToken() {
        byte[] bytes = new byte[TOKEN_BYTES];
        secureRandom.nextBytes(bytes);
        return "ses_" + Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
