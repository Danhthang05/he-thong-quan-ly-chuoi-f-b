package com.fnb.pos.branch.service;

import com.fnb.pos.branch.dto.BranchResponse;
import com.fnb.pos.branch.dto.CreateBranchRequest;
import com.fnb.pos.branch.dto.UpdateBranchRequest;
import com.fnb.pos.branch.entity.Branch;
import com.fnb.pos.branch.mapper.BranchMapper;
import com.fnb.pos.branch.repository.BranchRepository;
import com.fnb.pos.common.api.PageResponse;
import com.fnb.pos.common.exception.ConflictException;
import com.fnb.pos.common.exception.ResourceNotFoundException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
public class BranchService {

    private final BranchRepository branchRepository;

    public BranchService(BranchRepository branchRepository) {
        this.branchRepository = branchRepository;
    }

    @Transactional
    public BranchResponse create(CreateBranchRequest request) {
        String normalizedCode = normalizeCode(request.code());
        if (branchRepository.existsByCodeIgnoreCase(normalizedCode)) {
            throw new ConflictException("Branch code already exists: " + normalizedCode);
        }

        Branch branch = new Branch(
                normalizedCode,
                request.name().trim(),
                request.address().trim(),
                trimOrNull(request.phone())
        );
        return BranchMapper.toResponse(branchRepository.save(branch));
    }

    @Transactional(readOnly = true)
    public PageResponse<BranchResponse> list(boolean activeOnly, Pageable pageable) {
        Page<Branch> page = activeOnly
                ? branchRepository.findByActiveTrue(pageable)
                : branchRepository.findAll(pageable);
        return PageResponse.from(page, BranchMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public BranchResponse getById(Long id) {
        return BranchMapper.toResponse(getEntityById(id));
    }

    @Transactional(readOnly = true)
    public Branch getEntityById(Long id) {
        return branchRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Branch not found with id: " + id));
    }

    @Transactional
    public BranchResponse update(Long id, UpdateBranchRequest request) {
        Branch branch = getEntityById(id);
        String normalizedCode = normalizeCode(request.code());
        if (branchRepository.existsByCodeIgnoreCaseAndIdNot(normalizedCode, id)) {
            throw new ConflictException("Branch code already exists: " + normalizedCode);
        }

        branch.setCode(normalizedCode);
        branch.setName(request.name().trim());
        branch.setAddress(request.address().trim());
        branch.setPhone(trimOrNull(request.phone()));
        branch.setActive(request.active());

        return BranchMapper.toResponse(branchRepository.save(branch));
    }

    @Transactional
    public BranchResponse deactivate(Long id) {
        Branch branch = getEntityById(id);
        branch.setActive(false);
        return BranchMapper.toResponse(branchRepository.save(branch));
    }

    private String normalizeCode(String code) {
        return code.trim().toUpperCase(Locale.ROOT);
    }

    private String trimOrNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
