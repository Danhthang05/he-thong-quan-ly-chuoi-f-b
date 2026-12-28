package com.fnb.pos.table.entity;

import com.fnb.pos.branch.entity.Branch;
import com.fnb.pos.common.entity.BaseAuditableEntity;
import jakarta.persistence.*;

@Entity
@Table(
        name = "dining_tables",
        uniqueConstraints = @UniqueConstraint(name = "uq_dining_tables_branch_code", columnNames = {"branch_id", "table_code"})
)
public class DiningTable extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "branch_id", nullable = false)
    private Branch branch;

    @Column(name = "table_code", nullable = false, length = 32)
    private String tableCode;

    @Column(name = "table_name", nullable = false, length = 100)
    private String tableName;

    @Column(name = "capacity", nullable = false)
    private int capacity = 4;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 24)
    private TableStatus status = TableStatus.EMPTY;

    @Column(name = "qr_secret", nullable = false, unique = true, length = 128)
    private String qrSecret;

    @Column(name = "qr_version", nullable = false)
    private int qrVersion = 1;

    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    @Version
    @Column(name = "version", nullable = false)
    private Long version = 0L;

    public DiningTable() {
    }

    public DiningTable(Branch branch, String tableCode, String tableName, int capacity, String qrSecret) {
        this.branch = branch;
        this.tableCode = tableCode;
        this.tableName = tableName;
        this.capacity = capacity;
        this.status = TableStatus.EMPTY;
        this.qrSecret = qrSecret;
        this.qrVersion = 1;
        this.active = true;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Branch getBranch() {
        return branch;
    }

    public void setBranch(Branch branch) {
        this.branch = branch;
    }

    public String getTableCode() {
        return tableCode;
    }

    public void setTableCode(String tableCode) {
        this.tableCode = tableCode;
    }

    public String getTableName() {
        return tableName;
    }

    public void setTableName(String tableName) {
        this.tableName = tableName;
    }

    public int getCapacity() {
        return capacity;
    }

    public void setCapacity(int capacity) {
        this.capacity = capacity;
    }

    public TableStatus getStatus() {
        return status;
    }

    public void setStatus(TableStatus status) {
        this.status = status;
    }

    public String getQrSecret() {
        return qrSecret;
    }

    public void setQrSecret(String qrSecret) {
        this.qrSecret = qrSecret;
    }

    public int getQrVersion() {
        return qrVersion;
    }

    public void setQrVersion(int qrVersion) {
        this.qrVersion = qrVersion;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    public Long getVersion() {
        return version;
    }
}
