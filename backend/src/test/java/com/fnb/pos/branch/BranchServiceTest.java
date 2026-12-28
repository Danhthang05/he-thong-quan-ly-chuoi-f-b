package com.fnb.pos.branch;

import com.fnb.pos.branch.dto.BranchResponse;
import com.fnb.pos.branch.dto.CreateBranchRequest;
import com.fnb.pos.branch.entity.Branch;
import com.fnb.pos.branch.repository.BranchRepository;
import com.fnb.pos.branch.service.BranchService;
import com.fnb.pos.common.exception.ConflictException;
import com.fnb.pos.common.exception.ResourceNotFoundException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BranchServiceTest {

    @Mock
    private BranchRepository branchRepository;

    @InjectMocks
    private BranchService branchService;

    @Test
    void createNormalizesCodeAndPersists() {
        CreateBranchRequest request = new CreateBranchRequest(
                " hn-cg-01 ", " KafeFlow Cầu Giấy ", " 125 Xuân Thủy ", " 024-3888-1001 "
        );
        when(branchRepository.existsByCodeIgnoreCase("HN-CG-01")).thenReturn(false);
        when(branchRepository.save(any(Branch.class))).thenAnswer(inv -> {
            Branch b = inv.getArgument(0);
            b.setId(1L);
            return b;
        });

        BranchResponse response = branchService.create(request);

        assertThat(response.id()).isEqualTo(1L);
        assertThat(response.code()).isEqualTo("HN-CG-01");
        assertThat(response.name()).isEqualTo("KafeFlow Cầu Giấy");
        assertThat(response.phone()).isEqualTo("024-3888-1001");
        assertThat(response.active()).isTrue();
    }

    @Test
    void createDuplicateCodeThrowsConflict() {
        CreateBranchRequest request = new CreateBranchRequest("HN-CG-01", "Dup", "Addr", null);
        when(branchRepository.existsByCodeIgnoreCase("HN-CG-01")).thenReturn(true);

        assertThatThrownBy(() -> branchService.create(request))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("HN-CG-01");
    }

    @Test
    void getByIdMissingThrowsNotFound() {
        when(branchRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> branchService.getById(99L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void deactivateSetsActiveFalse() {
        Branch branch = new Branch("HN-CG-01", "Test", "Addr", null);
        branch.setId(1L);
        when(branchRepository.findById(1L)).thenReturn(Optional.of(branch));
        when(branchRepository.save(any(Branch.class))).thenAnswer(inv -> inv.getArgument(0));

        BranchResponse response = branchService.deactivate(1L);

        assertThat(response.active()).isFalse();
    }
}
