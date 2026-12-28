package com.fnb.pos.order.service;

import com.fnb.pos.auth.security.AuthenticatedUser;
import com.fnb.pos.auth.security.SecurityUtils;
import com.fnb.pos.common.exception.BadRequestException;
import com.fnb.pos.common.exception.ConflictException;
import com.fnb.pos.common.exception.ResourceNotFoundException;
import com.fnb.pos.menu.entity.*;
import com.fnb.pos.menu.repository.BranchMenuItemRepository;
import com.fnb.pos.menu.repository.MenuItemRepository;
import com.fnb.pos.order.dto.*;
import com.fnb.pos.order.entity.Order;
import com.fnb.pos.order.entity.OrderItem;
import com.fnb.pos.order.entity.OrderStatus;
import com.fnb.pos.order.entity.SelectedOption;
import com.fnb.pos.order.mapper.OrderMapper;
import com.fnb.pos.order.repository.OrderItemRepository;
import com.fnb.pos.order.repository.OrderRepository;
import com.fnb.pos.realtime.WebSocketEventPublisher;
import com.fnb.pos.session.entity.SessionStatus;
import com.fnb.pos.session.entity.TableSession;
import com.fnb.pos.session.repository.TableSessionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class OrderService {

    private static final DateTimeFormatter ORDER_DATE_FMT = DateTimeFormatter.ofPattern("yyMMdd");
    private static final List<OrderStatus> ACTIVE_KDS_STATUSES = List.of(OrderStatus.PENDING, OrderStatus.COOKING, OrderStatus.DONE);
    private final SecureRandom secureRandom = new SecureRandom();

    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final TableSessionRepository sessionRepository;
    private final MenuItemRepository menuItemRepository;
    private final BranchMenuItemRepository branchMenuItemRepository;
    private final WebSocketEventPublisher eventPublisher;

    public OrderService(
            OrderRepository orderRepository,
            OrderItemRepository orderItemRepository,
            TableSessionRepository sessionRepository,
            MenuItemRepository menuItemRepository,
            BranchMenuItemRepository branchMenuItemRepository,
            WebSocketEventPublisher eventPublisher
    ) {
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.sessionRepository = sessionRepository;
        this.menuItemRepository = menuItemRepository;
        this.branchMenuItemRepository = branchMenuItemRepository;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public OrderResponse placeOrderBySessionToken(String sessionToken, PlaceOrderRequest request) {
        String idempotencyKey = request.idempotencyKey().trim();
        Optional<Order> existing = orderRepository.findByIdempotencyKeyWithItems(idempotencyKey);
        if (existing.isPresent()) {
            return OrderMapper.toResponse(existing.get());
        }

        TableSession session = sessionRepository.findBySessionTokenWithTableAndBranch(sessionToken)
                .orElseThrow(() -> new ResourceNotFoundException("Invalid or expired session token"));

        if (session.getStatus() != SessionStatus.OPEN) {
            throw new ConflictException("Session is not open for new orders (current status: " + session.getStatus() + ")");
        }
        if (session.isExpired()) {
            throw new ConflictException("Session has expired; please ask staff to reopen the table");
        }

        Long branchId = session.getBranch().getId();
        Map<Long, BranchMenuItem> branchOverrides = branchMenuItemRepository.findByIdBranchId(branchId).stream()
                .collect(Collectors.toMap(o -> o.getId().getMenuItemId(), Function.identity()));

        String orderNumber = generateOrderNumber(branchId);
        Order order = new Order(session, session.getBranch(), orderNumber, idempotencyKey, trimOrNull(request.note()));

        for (OrderItemInput input : request.items()) {
            MenuItem menuItem = menuItemRepository.findByIdWithCategory(input.menuItemId())
                    .orElseThrow(() -> new ResourceNotFoundException("Menu item not found: " + input.menuItemId()));

            BranchMenuItem override = branchOverrides.get(menuItem.getId());
            boolean effectiveAvailable = menuItem.isAvailable() && (override == null || override.isAvailable());
            if (!effectiveAvailable) {
                throw new ConflictException("Menu item is currently sold out at this branch: " + menuItem.getName());
            }

            long unitPrice = (override != null && override.getPriceOverride() != null)
                    ? override.getPriceOverride()
                    : menuItem.getBasePrice();

            List<SelectedOption> resolvedOptions = validateAndResolveOptions(menuItem, input.selectedOptions());
            long optionsPrice = resolvedOptions.stream().mapToLong(SelectedOption::priceDelta).sum();

            OrderItem item = new OrderItem(
                    menuItem,
                    menuItem.getName(),
                    input.quantity(),
                    unitPrice,
                    resolvedOptions,
                    optionsPrice,
                    trimOrNull(input.note())
            );
            order.addItem(item);
        }

        Order saved = orderRepository.save(order);
        OrderResponse response = OrderMapper.toResponse(saved);
        eventPublisher.publishOrderEvent(branchId, session.getSessionToken(), "ORDER_CREATED", response);
        return response;
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> listKitchenOrders(Long branchId, boolean includeDone) {
        AuthenticatedUser user = SecurityUtils.getCurrentUser();
        SecurityUtils.requireBranchAccess(user, branchId);

        List<OrderStatus> statuses = includeDone
                ? ACTIVE_KDS_STATUSES
                : List.of(OrderStatus.PENDING, OrderStatus.COOKING);

        return orderRepository.findByBranchIdAndStatusesWithItems(branchId, statuses).stream()
                .map(OrderMapper::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> listOrdersBySessionId(Long sessionId) {
        return orderRepository.findBySessionIdWithItems(sessionId).stream()
                .map(OrderMapper::toResponse)
                .toList();
    }

    @Transactional
    public OrderResponse updateOrderStatus(Long orderId, OrderStatus newStatus) {
        Order order = orderRepository.findByIdWithItems(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + orderId));

        AuthenticatedUser user = SecurityUtils.getCurrentUser();
        SecurityUtils.requireBranchAccess(user, order.getBranch().getId());

        order.setStatus(newStatus);
        for (OrderItem item : order.getItems()) {
            if (item.getItemStatus() != OrderStatus.CANCELLED || newStatus == OrderStatus.CANCELLED) {
                item.setItemStatus(newStatus);
            }
        }
        Order saved = orderRepository.save(order);
        OrderResponse response = OrderMapper.toResponse(saved);
        eventPublisher.publishOrderEvent(
                saved.getBranch().getId(),
                saved.getSession().getSessionToken(),
                "ORDER_STATUS_UPDATED",
                response
        );
        return response;
    }

    @Transactional
    public OrderResponse updateOrderItemStatus(Long itemId, OrderStatus newStatus) {
        OrderItem item = orderItemRepository.findByIdWithOrder(itemId)
                .orElseThrow(() -> new ResourceNotFoundException("Order item not found with id: " + itemId));

        Order order = orderRepository.findByIdWithItems(item.getOrder().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));

        AuthenticatedUser user = SecurityUtils.getCurrentUser();
        SecurityUtils.requireBranchAccess(user, order.getBranch().getId());

        order.getItems().stream()
                .filter(i -> i.getId().equals(itemId))
                .findFirst()
                .ifPresent(i -> i.setItemStatus(newStatus));

        order.setStatus(deriveOrderStatus(order.getItems()));
        Order saved = orderRepository.save(order);
        OrderResponse response = OrderMapper.toResponse(saved);
        eventPublisher.publishOrderEvent(
                saved.getBranch().getId(),
                saved.getSession().getSessionToken(),
                "ORDER_STATUS_UPDATED",
                response
        );
        return response;
    }

    public List<SelectedOption> validateAndResolveOptions(MenuItem menuItem, List<SelectedOptionInput> inputs) {
        List<ModifierGroup> groups = menuItem.getModifiersConfig() == null ? List.of() : menuItem.getModifiersConfig();
        List<SelectedOptionInput> safeInputs = inputs == null ? List.of() : inputs;

        Map<String, ModifierGroup> groupMap = new LinkedHashMap<>();
        for (ModifierGroup g : groups) {
            groupMap.put(g.code().toLowerCase(Locale.ROOT), g);
        }

        Map<String, List<SelectedOptionInput>> groupedInputs = new HashMap<>();
        for (SelectedOptionInput in : safeInputs) {
            String key = in.groupCode().trim().toLowerCase(Locale.ROOT);
            if (!groupMap.containsKey(key)) {
                throw new BadRequestException("Unknown modifier group '" + in.groupCode() + "' for item " + menuItem.getName());
            }
            groupedInputs.computeIfAbsent(key, k -> new ArrayList<>()).add(in);
        }

        List<SelectedOption> resolved = new ArrayList<>();
        for (ModifierGroup group : groups) {
            String groupKey = group.code().toLowerCase(Locale.ROOT);
            List<SelectedOptionInput> chosen = groupedInputs.getOrDefault(groupKey, List.of());

            if (group.required() && chosen.size() < Math.max(1, group.minSelect())) {
                throw new BadRequestException("Modifier group '" + group.name() + "' is required for " + menuItem.getName());
            }
            if (chosen.size() < group.minSelect()) {
                throw new BadRequestException("Select at least " + group.minSelect() + " option(s) for '" + group.name() + "'");
            }
            if (chosen.size() > group.maxSelect()) {
                throw new BadRequestException("Select at most " + group.maxSelect() + " option(s) for '" + group.name() + "'");
            }

            Map<String, ModifierOption> optionMap = group.options().stream()
                    .collect(Collectors.toMap(o -> o.code().toLowerCase(Locale.ROOT), Function.identity()));
            Set<String> seenOptions = new HashSet<>();
            for (SelectedOptionInput input : chosen) {
                String optKey = input.optionCode().trim().toLowerCase(Locale.ROOT);
                ModifierOption opt = optionMap.get(optKey);
                if (opt == null) {
                    throw new BadRequestException("Unknown option '" + input.optionCode() + "' in group '" + group.name() + "'");
                }
                if (!seenOptions.add(optKey)) {
                    throw new BadRequestException("Duplicate option '" + input.optionCode() + "' in group '" + group.name() + "'");
                }
                resolved.add(new SelectedOption(group.code(), group.name(), opt.code(), opt.label(), opt.priceDelta()));
            }
        }
        return resolved;
    }

    private OrderStatus deriveOrderStatus(List<OrderItem> items) {
        if (items.isEmpty()) {
            return OrderStatus.PENDING;
        }
        boolean allCancelled = items.stream().allMatch(i -> i.getItemStatus() == OrderStatus.CANCELLED);
        if (allCancelled) {
            return OrderStatus.CANCELLED;
        }
        List<OrderItem> active = items.stream().filter(i -> i.getItemStatus() != OrderStatus.CANCELLED).toList();
        if (active.stream().allMatch(i -> i.getItemStatus() == OrderStatus.DONE)) {
            return OrderStatus.DONE;
        }
        if (active.stream().anyMatch(i -> i.getItemStatus() == OrderStatus.COOKING || i.getItemStatus() == OrderStatus.DONE)) {
            return OrderStatus.COOKING;
        }
        return OrderStatus.PENDING;
    }

    private String generateOrderNumber(Long branchId) {
        String date = LocalDate.now().format(ORDER_DATE_FMT);
        int rand = 1000 + secureRandom.nextInt(9000);
        return "ORD-B" + branchId + "-" + date + "-" + rand + "-" + Integer.toString(secureRandom.nextInt(36), 36).toUpperCase();
    }

    private String trimOrNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
