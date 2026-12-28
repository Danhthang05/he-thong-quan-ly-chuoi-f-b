package com.fnb.pos.menu.entity;

import com.fnb.pos.branch.entity.Branch;
import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "branch_menu_items")
public class BranchMenuItem {

    @EmbeddedId
    private BranchMenuItemId id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @MapsId("branchId")
    @JoinColumn(name = "branch_id", nullable = false)
    private Branch branch;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @MapsId("menuItemId")
    @JoinColumn(name = "menu_item_id", nullable = false)
    private MenuItem menuItem;

    @Column(name = "is_available", nullable = false)
    private boolean available = true;

    @Column(name = "price_override")
    private Long priceOverride;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public BranchMenuItem() {
    }

    public BranchMenuItem(Branch branch, MenuItem menuItem, boolean available, Long priceOverride) {
        this.id = new BranchMenuItemId(branch.getId(), menuItem.getId());
        this.branch = branch;
        this.menuItem = menuItem;
        this.available = available;
        this.priceOverride = priceOverride;
    }

    @PrePersist
    @PreUpdate
    protected void touchUpdatedAt() {
        this.updatedAt = Instant.now();
    }

    public BranchMenuItemId getId() {
        return id;
    }

    public Branch getBranch() {
        return branch;
    }

    public MenuItem getMenuItem() {
        return menuItem;
    }

    public boolean isAvailable() {
        return available;
    }

    public void setAvailable(boolean available) {
        this.available = available;
    }

    public Long getPriceOverride() {
        return priceOverride;
    }

    public void setPriceOverride(Long priceOverride) {
        this.priceOverride = priceOverride;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
