package com.fnb.pos.menu.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

import java.io.Serializable;
import java.util.Objects;

@Embeddable
public class BranchMenuItemId implements Serializable {

    @Column(name = "branch_id")
    private Long branchId;

    @Column(name = "menu_item_id")
    private Long menuItemId;

    public BranchMenuItemId() {
    }

    public BranchMenuItemId(Long branchId, Long menuItemId) {
        this.branchId = branchId;
        this.menuItemId = menuItemId;
    }

    public Long getBranchId() {
        return branchId;
    }

    public Long getMenuItemId() {
        return menuItemId;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof BranchMenuItemId that)) return false;
        return Objects.equals(branchId, that.branchId) && Objects.equals(menuItemId, that.menuItemId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(branchId, menuItemId);
    }
}
