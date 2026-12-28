package com.fnb.pos.menu.repository;

import com.fnb.pos.menu.entity.BranchMenuItem;
import com.fnb.pos.menu.entity.BranchMenuItemId;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BranchMenuItemRepository extends JpaRepository<BranchMenuItem, BranchMenuItemId> {

    List<BranchMenuItem> findByIdBranchId(Long branchId);
}
