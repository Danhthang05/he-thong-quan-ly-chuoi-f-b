package com.fnb.pos.table;

import com.fnb.pos.branch.entity.Branch;
import com.fnb.pos.branch.service.BranchService;
import com.fnb.pos.common.exception.ConflictException;
import com.fnb.pos.table.dto.CreateDiningTableRequest;
import com.fnb.pos.table.dto.DiningTableResponse;
import com.fnb.pos.table.entity.DiningTable;
import com.fnb.pos.table.entity.TableStatus;
import com.fnb.pos.table.repository.DiningTableRepository;
import com.fnb.pos.table.service.DiningTableService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DiningTableServiceTest {

    @Mock
    private DiningTableRepository tableRepository;

    @Mock
    private BranchService branchService;

    private DiningTableService tableService;

    private Branch branch;

    @BeforeEach
    void setUp() {
        tableService = new DiningTableService(tableRepository, branchService, "http://localhost:5173/order");
        branch = new Branch("HN-CG-01", "KafeFlow", "125 Xuan Thuy", null);
        branch.setId(1L);
    }

    @Test
    void createGeneratesQrSecretAndQrUrl() {
        when(branchService.getEntityById(1L)).thenReturn(branch);
        when(tableRepository.existsByBranchIdAndTableCodeIgnoreCase(1L, "T01")).thenReturn(false);
        when(tableRepository.save(any(DiningTable.class))).thenAnswer(inv -> {
            DiningTable t = inv.getArgument(0);
            t.setId(10L);
            return t;
        });

        DiningTableResponse res = tableService.create(1L, new CreateDiningTableRequest("t01", "Bàn 01", 4));

        assertThat(res.tableCode()).isEqualTo("T01");
        assertThat(res.status()).isEqualTo(TableStatus.EMPTY);
        assertThat(res.qrVersion()).isEqualTo(1);
        assertThat(res.qrSecret()).isNotBlank().hasSizeGreaterThanOrEqualTo(32);
        assertThat(res.qrUrl()).isEqualTo("http://localhost:5173/order?t=" + res.qrSecret());
    }

    @Test
    void createDuplicateTableCodeThrowsConflict() {
        when(branchService.getEntityById(1L)).thenReturn(branch);
        when(tableRepository.existsByBranchIdAndTableCodeIgnoreCase(1L, "T01")).thenReturn(true);

        assertThatThrownBy(() -> tableService.create(1L, new CreateDiningTableRequest("T01", "Bàn 01", 4)))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void rotateQrSecretChangesSecretAndIncrementsVersion() {
        DiningTable table = new DiningTable(branch, "T01", "Bàn 01", 4, "old-secret-value");
        table.setId(10L);
        when(tableRepository.findById(10L)).thenReturn(Optional.of(table));
        when(tableRepository.save(any(DiningTable.class))).thenAnswer(inv -> inv.getArgument(0));

        DiningTableResponse rotated = tableService.rotateQrSecret(10L);

        assertThat(rotated.qrVersion()).isEqualTo(2);
        assertThat(rotated.qrSecret()).isNotEqualTo("old-secret-value");
        assertThat(rotated.qrUrl()).endsWith("?t=" + rotated.qrSecret());
    }
}
