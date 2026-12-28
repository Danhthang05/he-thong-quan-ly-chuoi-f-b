package com.fnb.pos.session.entity;

import com.fnb.pos.branch.entity.Branch;
import com.fnb.pos.common.entity.BaseAuditableEntity;
import com.fnb.pos.table.entity.DiningTable;
import com.fnb.pos.user.entity.User;
import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "table_sessions")
public class TableSession extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "table_id", nullable = false)
    private DiningTable table;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "branch_id", nullable = false)
    private Branch branch;

    @Column(name = "session_token", nullable = false, unique = true, length = 128)
    private String sessionToken;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "opened_by")
    private User openedBy;

    @Column(name = "guest_count", nullable = false)
    private int guestCount = 1;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 24)
    private SessionStatus status = SessionStatus.OPEN;

    @Column(name = "opened_at", nullable = false)
    private Instant openedAt;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "closed_at")
    private Instant closedAt;

    @Version
    @Column(name = "version", nullable = false)
    private Long version = 0L;

    public TableSession() {
    }

    public TableSession(
            DiningTable table,
            Branch branch,
            String sessionToken,
            User openedBy,
            int guestCount,
            Instant openedAt,
            Instant expiresAt
    ) {
        this.table = table;
        this.branch = branch;
        this.sessionToken = sessionToken;
        this.openedBy = openedBy;
        this.guestCount = guestCount;
        this.status = SessionStatus.OPEN;
        this.openedAt = openedAt;
        this.expiresAt = expiresAt;
    }

    public boolean isExpired() {
        return Instant.now().isAfter(expiresAt);
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public DiningTable getTable() {
        return table;
    }

    public Branch getBranch() {
        return branch;
    }

    public String getSessionToken() {
        return sessionToken;
    }

    public User getOpenedBy() {
        return openedBy;
    }

    public int getGuestCount() {
        return guestCount;
    }

    public SessionStatus getStatus() {
        return status;
    }

    public void setStatus(SessionStatus status) {
        this.status = status;
    }

    public Instant getOpenedAt() {
        return openedAt;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }

    public Instant getClosedAt() {
        return closedAt;
    }

    public void setClosedAt(Instant closedAt) {
        this.closedAt = closedAt;
    }

    public Long getVersion() {
        return version;
    }
}
