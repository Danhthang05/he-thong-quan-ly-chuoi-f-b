package com.fnb.pos.report.service;

import com.fnb.pos.auth.security.SecurityUtils;
import com.fnb.pos.payment.entity.PaymentMethod;
import com.fnb.pos.payment.entity.PaymentStatus;
import com.fnb.pos.report.dto.DailyRevenuePoint;
import com.fnb.pos.report.dto.RevenueSummaryResponse;
import com.fnb.pos.report.dto.TopSellingItemResponse;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.TypedQuery;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class ReportService {

    @PersistenceContext
    private EntityManager entityManager;

    public RevenueSummaryResponse getRevenueSummary(Long requestedBranchId, LocalDate from, LocalDate to) {
        Long branchId = SecurityUtils.resolveBranchScope(SecurityUtils.getCurrentUser(), requestedBranchId);
        LocalDate toDate = (to == null) ? LocalDate.now(ZoneOffset.UTC) : to;
        LocalDate fromDate = (from == null) ? toDate.minusDays(29) : from;

        Instant start = fromDate.atStartOfDay(ZoneOffset.UTC).toInstant();
        Instant end = toDate.plusDays(1).atStartOfDay(ZoneOffset.UTC).toInstant();

        String jpql = """
                SELECT
                    COALESCE(SUM(p.paidAmount), 0),
                    COUNT(p.id),
                    COALESCE(SUM(CASE WHEN p.paymentMethod = :cash THEN p.paidAmount ELSE 0 END), 0),
                    COALESCE(SUM(CASE WHEN p.paymentMethod = :vietqr THEN p.paidAmount ELSE 0 END), 0)
                FROM Payment p
                WHERE p.status = :paid
                  AND p.paidAt >= :start
                  AND p.paidAt < :end
                  AND (:branchId IS NULL OR p.branch.id = :branchId)
                """;

        Object[] row = (Object[]) entityManager.createQuery(jpql)
                .setParameter("paid", PaymentStatus.PAID)
                .setParameter("cash", PaymentMethod.CASH)
                .setParameter("vietqr", PaymentMethod.VIETQR)
                .setParameter("start", start)
                .setParameter("end", end)
                .setParameter("branchId", branchId)
                .getSingleResult();

        long totalRevenue = ((Number) row[0]).longValue();
        long paidCount = ((Number) row[1]).longValue();
        long cashRevenue = ((Number) row[2]).longValue();
        long vietqrRevenue = ((Number) row[3]).longValue();
        long avgBill = paidCount == 0 ? 0L : totalRevenue / paidCount;

        return new RevenueSummaryResponse(
                branchId,
                fromDate,
                toDate,
                totalRevenue,
                paidCount,
                avgBill,
                cashRevenue,
                vietqrRevenue
        );
    }

    public List<DailyRevenuePoint> getDailyRevenue(Long requestedBranchId, LocalDate from, LocalDate to) {
        Long branchId = SecurityUtils.resolveBranchScope(SecurityUtils.getCurrentUser(), requestedBranchId);
        LocalDate toDate = (to == null) ? LocalDate.now(ZoneOffset.UTC) : to;
        LocalDate fromDate = (from == null) ? toDate.minusDays(6) : from;

        Instant start = fromDate.atStartOfDay(ZoneOffset.UTC).toInstant();
        Instant end = toDate.plusDays(1).atStartOfDay(ZoneOffset.UTC).toInstant();

        String jpql = """
                SELECT CAST(p.paidAt AS date), COALESCE(SUM(p.paidAmount), 0), COUNT(p.id)
                FROM Payment p
                WHERE p.status = :paid
                  AND p.paidAt >= :start
                  AND p.paidAt < :end
                  AND (:branchId IS NULL OR p.branch.id = :branchId)
                GROUP BY CAST(p.paidAt AS date)
                ORDER BY CAST(p.paidAt AS date) ASC
                """;

        @SuppressWarnings("unchecked")
        List<Object[]> rows = entityManager.createQuery(jpql)
                .setParameter("paid", PaymentStatus.PAID)
                .setParameter("start", start)
                .setParameter("end", end)
                .setParameter("branchId", branchId)
                .getResultList();

        return rows.stream().map(r -> {
            LocalDate date = (r[0] instanceof LocalDate ld) ? ld : LocalDate.parse(r[0].toString());
            long revenue = ((Number) r[1]).longValue();
            long count = ((Number) r[2]).longValue();
            return new DailyRevenuePoint(date, revenue, count);
        }).toList();
    }

    public List<TopSellingItemResponse> getTopSellingItems(Long requestedBranchId, LocalDate from, LocalDate to, int limit) {
        Long branchId = SecurityUtils.resolveBranchScope(SecurityUtils.getCurrentUser(), requestedBranchId);
        LocalDate toDate = (to == null) ? LocalDate.now(ZoneOffset.UTC) : to;
        LocalDate fromDate = (from == null) ? toDate.minusDays(29) : from;
        int safeLimit = Math.max(1, Math.min(limit, 50));

        Instant start = fromDate.atStartOfDay(ZoneOffset.UTC).toInstant();
        Instant end = toDate.plusDays(1).atStartOfDay(ZoneOffset.UTC).toInstant();

        String jpql = """
                SELECT new com.fnb.pos.report.dto.TopSellingItemResponse(
                    i.menuItem.id,
                    i.itemNameSnapshot,
                    COALESCE(SUM(i.quantity), 0),
                    COALESCE(SUM(i.lineTotal), 0)
                )
                FROM OrderItem i
                JOIN i.order o
                JOIN o.session s
                WHERE i.createdAt >= :start
                  AND i.createdAt < :end
                  AND i.itemStatus <> com.fnb.pos.order.entity.OrderStatus.CANCELLED
                  AND (:branchId IS NULL OR s.branch.id = :branchId)
                GROUP BY i.menuItem.id, i.itemNameSnapshot
                ORDER BY COALESCE(SUM(i.quantity), 0) DESC, COALESCE(SUM(i.lineTotal), 0) DESC
                """;

        TypedQuery<TopSellingItemResponse> query = entityManager.createQuery(jpql, TopSellingItemResponse.class)
                .setParameter("start", start)
                .setParameter("end", end)
                .setParameter("branchId", branchId)
                .setMaxResults(safeLimit);

        return query.getResultList();
    }
}
