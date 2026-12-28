package com.fnb.pos.order.entity;

import com.fnb.pos.common.entity.BaseAuditableEntity;
import com.fnb.pos.menu.entity.MenuItem;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "order_items")
public class OrderItem extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", nullable = false)
    private Order order;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "menu_item_id", nullable = false)
    private MenuItem menuItem;

    @Column(name = "item_name_snapshot", nullable = false, length = 150)
    private String itemNameSnapshot;

    @Column(name = "quantity", nullable = false)
    private int quantity;

    @Column(name = "unit_price", nullable = false)
    private long unitPrice;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "selected_options", columnDefinition = "jsonb", nullable = false)
    private List<SelectedOption> selectedOptions = new ArrayList<>();

    @Column(name = "options_price", nullable = false)
    private long optionsPrice;

    @Column(name = "line_total", nullable = false)
    private long lineTotal;

    @Enumerated(EnumType.STRING)
    @Column(name = "item_status", nullable = false, length = 24)
    private OrderStatus itemStatus = OrderStatus.PENDING;

    @Column(name = "note", length = 300)
    private String note;

    public OrderItem() {
    }

    public OrderItem(
            MenuItem menuItem,
            String itemNameSnapshot,
            int quantity,
            long unitPrice,
            List<SelectedOption> selectedOptions,
            long optionsPrice,
            String note
    ) {
        this.menuItem = menuItem;
        this.itemNameSnapshot = itemNameSnapshot;
        this.quantity = quantity;
        this.unitPrice = unitPrice;
        this.selectedOptions = selectedOptions == null ? new ArrayList<>() : new ArrayList<>(selectedOptions);
        this.optionsPrice = optionsPrice;
        this.lineTotal = (unitPrice + optionsPrice) * quantity;
        this.itemStatus = OrderStatus.PENDING;
        this.note = note;
    }

    public Long getId() {
        return id;
    }

    public Order getOrder() {
        return order;
    }

    public void setOrder(Order order) {
        this.order = order;
    }

    public MenuItem getMenuItem() {
        return menuItem;
    }

    public String getItemNameSnapshot() {
        return itemNameSnapshot;
    }

    public int getQuantity() {
        return quantity;
    }

    public long getUnitPrice() {
        return unitPrice;
    }

    public List<SelectedOption> getSelectedOptions() {
        return selectedOptions;
    }

    public long getOptionsPrice() {
        return optionsPrice;
    }

    public long getLineTotal() {
        return lineTotal;
    }

    public OrderStatus getItemStatus() {
        return itemStatus;
    }

    public void setItemStatus(OrderStatus itemStatus) {
        this.itemStatus = itemStatus;
    }

    public String getNote() {
        return note;
    }
}
