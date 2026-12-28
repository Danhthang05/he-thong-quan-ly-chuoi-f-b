package com.fnb.pos.table.repository;

import com.fnb.pos.table.entity.DiningTable;
import com.fnb.pos.table.entity.TableStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DiningTableRepository extends JpaRepository<DiningTable, Long> {

    boolean existsByBranchIdAndTableCodeIgnoreCase(Long branchId, String tableCode);

    boolean existsByBranchIdAndTableCodeIgnoreCaseAndIdNot(Long branchId, String tableCode, Long id);

    List<DiningTable> findByBranchIdOrderByTableCodeAsc(Long branchId);

    List<DiningTable> findByBranchIdAndActiveTrueOrderByTableCodeAsc(Long branchId);

    List<DiningTable> findByBranchIdAndStatusAndActiveTrueOrderByTableCodeAsc(Long branchId, TableStatus status);

    List<DiningTable> findByBranchIdAndStatusOrderByTableCodeAsc(Long branchId, TableStatus status);

    Optional<DiningTable> findByQrSecret(String qrSecret);
}
