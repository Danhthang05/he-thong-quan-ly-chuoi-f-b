package com.fnb.pos.payment.service;

import com.fnb.pos.auth.security.AuthenticatedUser;
import com.fnb.pos.auth.security.SecurityUtils;
import com.fnb.pos.common.exception.BadRequestException;
import com.fnb.pos.common.exception.ConflictException;
import com.fnb.pos.common.exception.ResourceNotFoundException;
import com.fnb.pos.order.entity.Order;
import com.fnb.pos.order.entity.OrderItem;
import com.fnb.pos.order.entity.OrderStatus;
import com.fnb.pos.order.repository.OrderRepository;
import com.fnb.pos.payment.dto.PaymentResponse;
import com.fnb.pos.payment.dto.VietQrWebhookRequest;
import com.fnb.pos.payment.entity.Payment;
import com.fnb.pos.payment.entity.PaymentMethod;
import com.fnb.pos.payment.entity.PaymentStatus;
import com.fnb.pos.payment.repository.PaymentRepository;
import com.fnb.pos.realtime.WebSocketEventPublisher;
import com.fnb.pos.session.entity.SessionStatus;
import com.fnb.pos.session.entity.TableSession;
import com.fnb.pos.session.repository.TableSessionRepository;
import com.fnb.pos.table.entity.DiningTable;
import com.fnb.pos.table.entity.TableStatus;
import com.fnb.pos.table.repository.DiningTableRepository;
import com.fnb.pos.user.entity.User;
import com.fnb.pos.user.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Optional;

@Service
public class PaymentService {

    private static final DateTimeFormatter REF_DATE_FMT = DateTimeFormatter.ofPattern("yyMMdd");
    private final SecureRandom secureRandom = new SecureRandom();

    private final PaymentRepository paymentRepository;
    private final TableSessionRepository sessionRepository;
    private final OrderRepository orderRepository;
    private final DiningTableRepository tableRepository;
    private final UserRepository userRepository;
    private final VietQrService vietQrService;
    private final WebSocketEventPublisher eventPublisher;

    public PaymentService(
            PaymentRepository paymentRepository,
            TableSessionRepository sessionRepository,
            OrderRepository orderRepository,
            DiningTableRepository tableRepository,
            UserRepository userRepository,
            VietQrService vietQrService,
            WebSocketEventPublisher eventPublisher
    ) {
        this.paymentRepository = paymentRepository;
        this.sessionRepository = sessionRepository;
        this.orderRepository = orderRepository;
        this.tableRepository = tableRepository;
        this.userRepository = userRepository;
        this.vietQrService = vietQrService;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public PaymentResponse initiateForSession(Long sessionId, PaymentMethod method) {
        TableSession session = sessionRepository.findByIdWithTableAndBranch(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Table session not found: " + sessionId));

        AuthenticatedUser current = SecurityUtils.getCurrentUser();
        SecurityUtils.requireBranchAccess(current, session.getBranch().getId());

        return createOrReusePendingPayment(session, method);
    }

    @Transactional
    public PaymentResponse requestPaymentBySessionToken(String sessionToken) {
        TableSession session = sessionRepository.findBySessionTokenWithTableAndBranch(sessionToken)
                .orElseThrow(() -> new ResourceNotFoundException("Invalid session token"));

        PaymentResponse response = createOrReusePendingPayment(session, PaymentMethod.VIETQR);
        eventPublisher.publishToCashier(session.getBranch().getId(), "PAYMENT_REQUESTED", response);
        return response;
    }

    @Transactional
    public PaymentResponse confirmCashPayment(Long paymentId) {
        Payment payment = paymentRepository.findByIdWithDetails(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found: " + paymentId));

        AuthenticatedUser current = SecurityUtils.getCurrentUser();
        SecurityUtils.requireBranchAccess(current, payment.getBranch().getId());

        if (payment.getStatus() == PaymentStatus.PAID) {
            return toResponse(payment);
        }
        if (payment.getStatus() != PaymentStatus.PENDING) {
            throw new ConflictException("Payment cannot be confirmed from status: " + payment.getStatus());
        }

        User cashier = userRepository.findById(current.getId()).orElse(null);
        payment.setConfirmedBy(cashier);
        return settlePaymentAsPaid(payment, payment.getExpectedAmount(), "CASH-" + payment.getPaymentReference());
    }

    @Transactional
    public PaymentResponse handleVietQrWebhook(VietQrWebhookRequest request) {
        Optional<Payment> existingByTx = paymentRepository.findByProviderTxIdWithDetails(request.providerTxId().trim());
        if (existingByTx.isPresent()) {
            return toResponse(existingByTx.get());
        }

        Payment payment = paymentRepository.findByPaymentReferenceWithDetails(request.paymentReference().trim())
                .orElseThrow(() -> new ResourceNotFoundException("Payment reference not found: " + request.paymentReference()));

        if (payment.getStatus() == PaymentStatus.PAID) {
            return toResponse(payment);
        }
        if (request.paidAmount() < payment.getExpectedAmount()) {
            throw new BadRequestException(
                    "Paid amount (" + request.paidAmount() + ") is less than expected (" + payment.getExpectedAmount() + ")"
            );
        }

        return settlePaymentAsPaid(payment, request.paidAmount(), request.providerTxId().trim());
    }

    private PaymentResponse createOrReusePendingPayment(TableSession session, PaymentMethod method) {
        if (session.getStatus() == SessionStatus.PAID || session.getStatus() == SessionStatus.CANCELLED) {
            throw new ConflictException("Session is already closed (" + session.getStatus() + ")");
        }

        long expectedAmount = computeSessionTotal(session.getId());
        if (expectedAmount <= 0) {
            throw new BadRequestException("Cannot initiate payment for a session with 0 VND total");
        }

        Optional<Payment> existingPending = paymentRepository.findFirstBySessionIdAndStatusOrderByCreatedAtDesc(
                session.getId(), PaymentStatus.PENDING
        );
        if (existingPending.isPresent()
                && existingPending.get().getPaymentMethod() == method
                && existingPending.get().getExpectedAmount() == expectedAmount) {
            return toResponse(existingPending.get());
        }

        String reference = generatePaymentReference(session.getBranch().getId());
        String qrUrl = method == PaymentMethod.VIETQR
                ? vietQrService.buildQrImageUrl(expectedAmount, reference)
                : null;

        session.setStatus(SessionStatus.PENDING_PAYMENT);
        sessionRepository.save(session);

        Payment payment = new Payment(session, session.getBranch(), reference, method, expectedAmount, qrUrl);
        return toResponse(paymentRepository.save(payment));
    }

    private PaymentResponse settlePaymentAsPaid(Payment payment, long paidAmount, String providerTxId) {
        Instant now = Instant.now();
        payment.setStatus(PaymentStatus.PAID);
        payment.setPaidAmount(paidAmount);
        payment.setProviderTxId(providerTxId);
        payment.setPaidAt(now);
        Payment saved = paymentRepository.save(payment);

        TableSession session = saved.getSession();
        session.setStatus(SessionStatus.PAID);
        session.setClosedAt(now);
        sessionRepository.save(session);

        DiningTable table = session.getTable();
        table.setStatus(TableStatus.EMPTY);
        tableRepository.save(table);

        PaymentResponse response = toResponse(saved);
        eventPublisher.publishToCashier(saved.getBranch().getId(), "PAYMENT_PAID", response);
        eventPublisher.publishToSession(saved.getBranch().getId(), session.getSessionToken(), "PAYMENT_PAID", response);
        return response;
    }

    private long computeSessionTotal(Long sessionId) {
        List<Order> orders = orderRepository.findBySessionIdWithItems(sessionId);
        return orders.stream()
                .filter(o -> o.getStatus() != OrderStatus.CANCELLED)
                .flatMap(o -> o.getItems().stream())
                .filter(i -> i.getItemStatus() != OrderStatus.CANCELLED)
                .mapToLong(OrderItem::getLineTotal)
                .sum();
    }

    private String generatePaymentReference(Long branchId) {
        String date = LocalDate.now().format(REF_DATE_FMT);
        int rand = 1000 + secureRandom.nextInt(9000);
        return "FNB-B" + branchId + "-" + date + "-" + rand;
    }

    public PaymentResponse toResponse(Payment p) {
        return new PaymentResponse(
                p.getId(),
                p.getSession().getId(),
                p.getBranch().getId(),
                p.getSession().getTable().getTableCode(),
                p.getSession().getTable().getTableName(),
                p.getPaymentReference(),
                p.getPaymentMethod(),
                p.getExpectedAmount(),
                p.getPaidAmount(),
                p.getStatus(),
                p.getProviderTxId(),
                p.getVietqrPayload(),
                vietQrService.getBankName(),
                vietQrService.getAccountNo(),
                vietQrService.getAccountName(),
                p.getPaidAt(),
                p.getCreatedAt()
        );
    }
}
