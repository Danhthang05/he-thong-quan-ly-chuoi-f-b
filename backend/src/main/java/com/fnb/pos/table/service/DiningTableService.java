package com.fnb.pos.table.service;

import com.fnb.pos.branch.entity.Branch;
import com.fnb.pos.branch.service.BranchService;
import com.fnb.pos.common.exception.ConflictException;
import com.fnb.pos.common.exception.ResourceNotFoundException;
import com.fnb.pos.table.dto.CreateDiningTableRequest;
import com.fnb.pos.table.dto.DiningTableResponse;
import com.fnb.pos.table.dto.UpdateDiningTableRequest;
import com.fnb.pos.table.entity.DiningTable;
import com.fnb.pos.table.entity.TableStatus;
import com.fnb.pos.table.mapper.DiningTableMapper;
import com.fnb.pos.table.repository.DiningTableRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.List;
import java.util.Locale;

@Service
public class DiningTableService {

    private static final int QR_SECRET_BYTES = 24;
    private final SecureRandom secureRandom = new SecureRandom();

    private final DiningTableRepository tableRepository;
    private final BranchService branchService;
    private final String qrBaseUrl;

    public DiningTableService(
            DiningTableRepository tableRepository,
            BranchService branchService,
            @Value("${app.qr.base-url}") String qrBaseUrl
    ) {
        this.tableRepository = tableRepository;
        this.branchService = branchService;
        this.qrBaseUrl = qrBaseUrl;
    }

    @Transactional
    public DiningTableResponse create(Long branchId, CreateDiningTableRequest request) {
        Branch branch = branchService.getEntityById(branchId);
        String normalizedCode = normalizeCode(request.tableCode());

        if (tableRepository.existsByBranchIdAndTableCodeIgnoreCase(branchId, normalizedCode)) {
            throw new ConflictException("Table code '" + normalizedCode + "' already exists in branch " + branch.getCode());
        }

        DiningTable table = new DiningTable(
                branch,
                normalizedCode,
                request.tableName().trim(),
                request.capacity(),
                generateQrSecret()
        );
        return DiningTableMapper.toResponse(tableRepository.save(table), qrBaseUrl);
    }

    @Transactional(readOnly = true)
    public List<DiningTableResponse> listByBranch(Long branchId, TableStatus status, boolean includeInactive) {
        branchService.getEntityById(branchId);

        List<DiningTable> tables;
        if (status != null) {
            tables = includeInactive
                    ? tableRepository.findByBranchIdAndStatusOrderByTableCodeAsc(branchId, status)
                    : tableRepository.findByBranchIdAndStatusAndActiveTrueOrderByTableCodeAsc(branchId, status);
        } else {
            tables = includeInactive
                    ? tableRepository.findByBranchIdOrderByTableCodeAsc(branchId)
                    : tableRepository.findByBranchIdAndActiveTrueOrderByTableCodeAsc(branchId);
        }

        return tables.stream()
                .map(table -> DiningTableMapper.toResponse(table, qrBaseUrl))
                .toList();
    }

    @Transactional(readOnly = true)
    public DiningTableResponse getById(Long id) {
        return DiningTableMapper.toResponse(getEntityById(id), qrBaseUrl);
    }

    @Transactional(readOnly = true)
    public DiningTable getEntityById(Long id) {
        return tableRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Dining table not found with id: " + id));
    }

    @Transactional
    public DiningTableResponse update(Long id, UpdateDiningTableRequest request) {
        DiningTable table = getEntityById(id);
        String normalizedCode = normalizeCode(request.tableCode());
        Long branchId = table.getBranch().getId();

        if (tableRepository.existsByBranchIdAndTableCodeIgnoreCaseAndIdNot(branchId, normalizedCode, id)) {
            throw new ConflictException("Table code '" + normalizedCode + "' already exists in branch " + table.getBranch().getCode());
        }

        table.setTableCode(normalizedCode);
        table.setTableName(request.tableName().trim());
        table.setCapacity(request.capacity());
        table.setActive(request.active());

        return DiningTableMapper.toResponse(tableRepository.save(table), qrBaseUrl);
    }

    @Transactional
    public DiningTableResponse updateStatus(Long id, TableStatus status) {
        DiningTable table = getEntityById(id);
        table.setStatus(status);
        return DiningTableMapper.toResponse(tableRepository.save(table), qrBaseUrl);
    }

    @Transactional
    public DiningTableResponse rotateQrSecret(Long id) {
        DiningTable table = getEntityById(id);
        table.setQrSecret(generateQrSecret());
        table.setQrVersion(table.getQrVersion() + 1);
        return DiningTableMapper.toResponse(tableRepository.save(table), qrBaseUrl);
    }

    @Transactional
    public DiningTableResponse deactivate(Long id) {
        DiningTable table = getEntityById(id);
        table.setActive(false);
        return DiningTableMapper.toResponse(tableRepository.save(table), qrBaseUrl);
    }

    private String generateQrSecret() {
        byte[] bytes = new byte[QR_SECRET_BYTES];
        secureRandom.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String normalizeCode(String code) {
        return code.trim().toUpperCase(Locale.ROOT);
    }
}
