import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LogOut,
  RotateCw,
  LayoutGrid,
  Menu,
  X,
  ExternalLink,
} from 'lucide-react';
import { apiFetch, formatVnd } from '../../api/client';
import { useAuth } from '../../hooks/useAuth';
import {
  Branch,
  DailyRevenuePoint,
  DiningTable,
  MenuItem,
  PageResponse,
  RevenueSummary,
  StaffUser,
  TopSellingItem,
} from '../../types/api';
import { FoodIcon } from '../../components/FoodIcon';

type AdminTab = 'reports' | 'branches' | 'tables' | 'menu' | 'users';
type DateRangeKey = 'today' | '7d' | 'month';

const BAR_COLORS = ['#C0321B', '#FF8420', '#0E7647', '#6E2B62', '#1663A8'];

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDateRange(key: DateRangeKey): { fromDate: string; toDate: string } {
  const now = new Date();
  const toDate = toIsoDate(now);
  if (key === 'today') return { fromDate: toDate, toDate };
  if (key === '7d') {
    const d = new Date(now);
    d.setDate(d.getDate() - 6);
    return { fromDate: toIsoDate(d), toDate };
  }
  const first = new Date(now.getFullYear(), now.getMonth(), 1);
  return { fromDate: toIsoDate(first), toDate };
}

function dayLabel(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`);
  const day = d.getDay();
  return day === 0 ? 'CN' : `T${day + 1}`;
}

export const AdminDashboardPage: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<AdminTab>('reports');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState<number | null>(
    user?.role === 'SUPER_ADMIN' ? null : user?.branchId ?? null
  );
  const [rangeKey, setRangeKey] = useState<DateRangeKey>('today');

  const [summary, setSummary] = useState<RevenueSummary | null>(null);
  const [dailyPoints, setDailyPoints] = useState<DailyRevenuePoint[]>([]);
  const [topItems, setTopItems] = useState<TopSellingItem[]>([]);
  const [tableStats, setTableStats] = useState<{ occupied: number; total: number }>({
    occupied: 0,
    total: 0,
  });

  const [tables, setTables] = useState<DiningTable[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    apiFetch<PageResponse<Branch>>('/api/v1/branches?size=50')
      .then((res) => {
        setBranches(res.items);
        if (user?.role !== 'SUPER_ADMIN' && !selectedBranchId && res.items.length > 0) {
          setSelectedBranchId(res.items[0].id);
        }
      })
      .catch(() => {});
  }, []);

  const loadReports = async () => {
    try {
      const range = getDateRange(rangeKey);
      const sevenRange = getDateRange('7d');
      const branchParam = selectedBranchId ? `&branchId=${selectedBranchId}` : '';

      const [sum, daily, top] = await Promise.all([
        apiFetch<RevenueSummary>(
          `/api/v1/reports/revenue-summary?fromDate=${range.fromDate}&toDate=${range.toDate}${branchParam}`
        ),
        apiFetch<DailyRevenuePoint[]>(
          `/api/v1/reports/daily-revenue?fromDate=${sevenRange.fromDate}&toDate=${sevenRange.toDate}${branchParam}`
        ).catch(() => [] as DailyRevenuePoint[]),
        apiFetch<TopSellingItem[]>(
          `/api/v1/reports/top-items?fromDate=${range.fromDate}&toDate=${range.toDate}${branchParam}`
        ),
      ]);

      setSummary(sum);
      setDailyPoints(daily);
      setTopItems(top);

      // Compute occupied / total tables across selected branch or all branches
      const targetBranches = selectedBranchId
        ? branches.filter((b) => b.id === selectedBranchId)
        : branches;
      if (targetBranches.length > 0) {
        const allTables = await Promise.all(
          targetBranches.map((b) =>
            apiFetch<DiningTable[]>(`/api/v1/branches/${b.id}/tables`).catch(() => [] as DiningTable[])
          )
        );
        const flat = allTables.flat();
        const occupied = flat.filter((t) => t.status === 'OCCUPIED').length;
        setTableStats({ occupied, total: flat.length });
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi tải báo cáo');
    }
  };

  const loadTabData = async () => {
    try {
      if (tab === 'reports') {
        await loadReports();
      } else if (tab === 'tables') {
        const targetId = selectedBranchId ?? branches[0]?.id;
        if (targetId) {
          const data = await apiFetch<DiningTable[]>(
            `/api/v1/branches/${targetId}/tables?includeInactive=true`
          );
          setTables(data);
        }
      } else if (tab === 'menu') {
        const data = await apiFetch<MenuItem[]>('/api/v1/menu-items');
        setMenuItems(data);
      } else if (tab === 'users') {
        const qs = user?.role === 'SUPER_ADMIN' ? '' : `?branchId=${user?.branchId}`;
        const data = await apiFetch<StaffUser[]>(`/api/v1/users${qs}`);
        setUsers(data);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi tải dữ liệu');
    }
  };

  useEffect(() => {
    loadTabData();
  }, [tab, selectedBranchId, rangeKey, branches.length]);

  const rotateQr = async (tableId: number) => {
    try {
      await apiFetch(`/api/v1/tables/${tableId}/rotate-qr`, { method: 'POST' });
      showToast('Đã xoay vòng mã QR mới');
      await loadTabData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xoay QR');
    }
  };

  const totalItemsSold = useMemo(
    () => topItems.reduce((sum, it) => sum + it.totalQuantity, 0),
    [topItems]
  );

  // Fill 7 days chart so bars always look balanced T2 -> CN
  const chartData = useMemo(() => {
    const map = new Map<string, DailyRevenuePoint>();
    dailyPoints.forEach((p) => map.set(p.date, p));
    const days: DailyRevenuePoint[] = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const iso = toIsoDate(d);
      days.push(map.get(iso) || { date: iso, totalRevenue: 0, orderCount: 0 });
    }
    const maxRev = Math.max(1, ...days.map((d) => d.totalRevenue));
    const sorted = [...days].map((d) => d.totalRevenue).sort((a, b) => b - a);
    const peakThreshold = sorted[1] > 0 ? sorted[1] : sorted[0];
    return days.map((d) => ({
      ...d,
      label: dayLabel(d.date),
      pct: d.totalRevenue > 0 ? Math.max(14, Math.round((d.totalRevenue / maxRev) * 100)) : 8,
      isPeak: d.totalRevenue > 0 && d.totalRevenue >= peakThreshold,
    }));
  }, [dailyPoints]);

  const maxItemQty = useMemo(
    () => Math.max(1, ...topItems.map((it) => it.totalQuantity)),
    [topItems]
  );

  const navItems: { id: AdminTab; label: string }[] = [
    { id: 'reports', label: 'Báo cáo' },
    { id: 'branches', label: 'Chi nhánh' },
    { id: 'tables', label: 'Bàn và mã QR' },
    { id: 'menu', label: 'Thực đơn' },
    { id: 'users', label: 'Nhân viên' },
  ];

  const handleNav = (id: AdminTab) => {
    setTab(id);
    setDrawerOpen(false);
  };

  const rangeTitle =
    rangeKey === 'today' ? 'Doanh thu hôm nay' : rangeKey === '7d' ? 'Doanh thu 7 ngày' : 'Doanh thu tháng';

  return (
    <div className="min-h-screen bg-kf-cream flex">
      {toast && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 lg:left-auto lg:translate-x-0 lg:right-4 z-50 bg-kf-plum text-white text-sm font-semibold px-5 py-2.5 rounded-full shadow-lift">
          {toast}
        </div>
      )}

      {/* Mobile Drawer Backdrop */}
      {drawerOpen && (
        <div
          className="fixed inset-0 bg-kf-plum/50 z-40 lg:hidden"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      {/* Dark Plum Sidebar matching wireframe */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-56 bg-kf-plum text-white flex flex-col shrink-0 transition-transform duration-200 ${
          drawerOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="px-5 pt-6 pb-5 flex items-center justify-between">
          <span className="text-2xl font-extrabold text-kf-amber tracking-tight">KafeFlow</span>
          <button
            onClick={() => setDrawerOpen(false)}
            className="lg:hidden p-1 rounded-lg text-white/70 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 space-y-1.5">
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-bold transition ${
                  active
                    ? 'bg-kf-orange text-white shadow-sm'
                    : 'text-white/85 hover:bg-kf-plumSoft hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-1">
          <Link
            to="/staff"
            className="w-full flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium text-kf-amber hover:bg-kf-plumSoft transition"
          >
            <LayoutGrid className="w-4 h-4" /> Mở POS / KDS
          </Link>
          <button
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="w-full flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium text-white/75 hover:bg-kf-plumSoft hover:text-white transition"
          >
            <LogOut className="w-4 h-4" /> Đăng xuất
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 space-y-5">
        {/* Header */}
        <header className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-white text-kf-ink shadow-card"
              aria-label="Mở menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-xl sm:text-2xl font-extrabold text-kf-ink truncate">
              {tab === 'reports' && 'Báo cáo nhà hàng'}
              {tab === 'branches' && 'Chi nhánh'}
              {tab === 'tables' && 'Bàn và mã QR'}
              {tab === 'menu' && 'Thực đơn'}
              {tab === 'users' && 'Nhân viên'}
            </h1>
          </div>

          {branches.length > 0 && (tab === 'reports' || tab === 'tables') && (
            <div className="inline-flex items-center bg-white rounded-xl px-3 py-2 shadow-card text-sm">
              <span className="text-kf-muted font-medium mr-1.5 hidden sm:inline">Chi nhánh:</span>
              <select
                value={selectedBranchId ?? ''}
                onChange={(e) =>
                  setSelectedBranchId(e.target.value ? Number(e.target.value) : null)
                }
                className="font-bold text-kf-ink bg-transparent focus:outline-none cursor-pointer"
              >
                {user?.role === 'SUPER_ADMIN' && tab === 'reports' && (
                  <option value="">Tất cả</option>
                )}
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </header>

        {/* Tab: Báo cáo (matches screenshot!) */}
        {tab === 'reports' && (
          <div className="space-y-5">
            {/* 4 Colorful KPI Cards */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="bg-kf-crimson text-white rounded-2xl p-4 sm:p-5 shadow-card">
                <p className="text-xs font-semibold text-white/90">{rangeTitle}</p>
                <p className="text-xl sm:text-2xl font-extrabold mt-1.5 tabular-nums truncate">
                  {formatVnd(summary?.totalRevenue ?? 0)}
                </p>
              </div>

              <div className="bg-kf-orange text-kf-ink rounded-2xl p-4 sm:p-5 shadow-card">
                <p className="text-xs font-bold opacity-85">Số đơn</p>
                <p className="text-2xl sm:text-3xl font-extrabold mt-1 tabular-nums">
                  {summary?.paidPaymentsCount ?? 0}
                </p>
              </div>

              <div className="bg-kf-green text-white rounded-2xl p-4 sm:p-5 shadow-card">
                <p className="text-xs font-semibold text-white/90">Số món đã bán</p>
                <p className="text-2xl sm:text-3xl font-extrabold mt-1 tabular-nums">
                  {totalItemsSold}
                </p>
              </div>

              <div className="bg-kf-amber text-kf-ink rounded-2xl p-4 sm:p-5 shadow-card">
                <p className="text-xs font-bold opacity-85">Bàn đang có khách</p>
                <p className="text-2xl sm:text-3xl font-extrabold mt-1 tabular-nums">
                  {tableStats.occupied}/{tableStats.total}
                </p>
              </div>
            </section>

            {/* Doanh thu 7 ngày qua Bar Chart */}
            <section className="bg-white rounded-3xl p-5 sm:p-6 shadow-card">
              <h2 className="text-base font-extrabold text-kf-ink mb-5">Doanh thu 7 ngày qua</h2>
              <div className="h-48 sm:h-56 flex items-end justify-between gap-2 sm:gap-4 pt-6 border-b border-kf-creamDeep">
                {chartData.map((bar) => (
                  <div
                    key={bar.date}
                    className="flex-1 h-full flex flex-col items-center justify-end group relative"
                  >
                    <div className="opacity-0 group-hover:opacity-100 pointer-events-none transition absolute -top-7 bg-kf-plum text-white text-[11px] font-bold px-2 py-1 rounded-lg whitespace-nowrap shadow-sm z-10 tabular-nums">
                      {formatVnd(bar.totalRevenue)}
                    </div>
                    <div
                      style={{ height: `${bar.pct}%` }}
                      className={`w-full rounded-t-xl transition-all duration-300 ${
                        bar.isPeak
                          ? 'bg-kf-crimson group-hover:bg-kf-crimsonDark'
                          : bar.totalRevenue > 0
                          ? 'bg-kf-orange group-hover:bg-kf-orangeDark'
                          : 'bg-kf-creamDeep'
                      }`}
                    />
                  </div>
                ))}
              </div>
              <div className="flex justify-between gap-2 sm:gap-4 mt-2.5">
                {chartData.map((bar) => (
                  <div
                    key={bar.date}
                    className="flex-1 text-center text-xs font-bold text-kf-muted"
                  >
                    {bar.label}
                  </div>
                ))}
              </div>
            </section>

            {/* Số lượng món bán được Card */}
            <section className="bg-white rounded-3xl p-5 sm:p-6 shadow-card">
              <div className="flex items-center justify-between gap-3 flex-wrap mb-5">
                <h2 className="text-base font-extrabold text-kf-ink">Số lượng món bán được</h2>
                <div className="inline-flex gap-1.5">
                  {(
                    [
                      { key: 'today', label: 'Hôm nay' },
                      { key: '7d', label: '7 ngày' },
                      { key: 'month', label: 'Tháng này' },
                    ] as { key: DateRangeKey; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.key}
                      onClick={() => setRangeKey(opt.key)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                        rangeKey === opt.key
                          ? 'bg-kf-plum text-white'
                          : 'bg-kf-cream text-kf-ink hover:bg-kf-creamDeep'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {topItems.length === 0 ? (
                <div className="py-8 text-center text-sm text-kf-muted">
                  Chưa có dữ liệu bán hàng trong khoảng thời gian này.
                </div>
              ) : (
                <div className="space-y-3.5">
                  {topItems.slice(0, 8).map((item, idx) => {
                    const widthPct = Math.max(8, Math.round((item.totalQuantity / maxItemQty) * 100));
                    const color = BAR_COLORS[idx % BAR_COLORS.length];
                    return (
                      <div
                        key={item.menuItemId}
                        className="flex items-center gap-3 sm:gap-4"
                      >
                        <FoodIcon name={item.itemName} size="sm" />
                        <div className="w-24 sm:w-36 text-sm font-bold text-kf-ink truncate shrink-0">
                          {item.itemName}
                        </div>
                        <div className="flex-1 h-4 rounded-full bg-kf-cream overflow-hidden hidden sm:block">
                          <div
                            style={{ width: `${widthPct}%`, backgroundColor: color }}
                            className="h-full rounded-full transition-all duration-300"
                          />
                        </div>
                        <div className="ml-auto sm:ml-0 text-right shrink-0 w-16 text-xs sm:text-sm font-extrabold text-kf-ink tabular-nums">
                          {item.totalQuantity} phần
                        </div>
                        <div className="hidden sm:block text-right shrink-0 w-24 text-xs font-semibold text-kf-muted tabular-nums">
                          {formatVnd(item.totalRevenue)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* Tab: Chi nhánh */}
        {tab === 'branches' && (
          <div className="bg-white rounded-3xl shadow-card overflow-x-auto">
            <table className="w-full text-sm min-w-[540px]">
              <thead className="bg-kf-cream/70 text-kf-muted text-left">
                <tr>
                  <th className="px-5 py-3.5 font-bold">Mã</th>
                  <th className="px-5 py-3.5 font-bold">Tên chi nhánh</th>
                  <th className="px-5 py-3.5 font-bold">Địa chỉ</th>
                  <th className="px-5 py-3.5 font-bold">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-kf-creamDeep">
                {branches.map((b) => (
                  <tr key={b.id} className="hover:bg-kf-cream/30">
                    <td className="px-5 py-3.5 font-mono font-bold text-kf-plum">{b.code}</td>
                    <td className="px-5 py-3.5 font-bold text-kf-ink">{b.name}</td>
                    <td className="px-5 py-3.5 text-kf-muted">{b.address || '—'}</td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                          b.active
                            ? 'bg-kf-green/15 text-kf-green'
                            : 'bg-kf-blush text-kf-crimson'
                        }`}
                      >
                        {b.active ? 'Hoạt động' : 'Ngưng'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab: Bàn và mã QR */}
        {tab === 'tables' && (
          <div className="bg-white rounded-3xl shadow-card overflow-x-auto">
            <table className="w-full text-sm min-w-[560px]">
              <thead className="bg-kf-cream/70 text-kf-muted text-left">
                <tr>
                  <th className="px-5 py-3.5 font-bold">Bàn</th>
                  <th className="px-5 py-3.5 font-bold">Sức chứa</th>
                  <th className="px-5 py-3.5 font-bold">Trạng thái</th>
                  <th className="px-5 py-3.5 font-bold">QR Version</th>
                  <th className="px-5 py-3.5 font-bold text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-kf-creamDeep">
                {tables.map((t) => (
                  <tr key={t.id} className="hover:bg-kf-cream/30">
                    <td className="px-5 py-3.5 font-extrabold text-kf-ink">Bàn {t.tableNumber}</td>
                    <td className="px-5 py-3.5 text-kf-muted">{t.capacity} chỗ</td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                          t.status === 'OCCUPIED'
                            ? 'bg-kf-green/15 text-kf-green'
                            : 'bg-kf-cream text-kf-muted'
                        }`}
                      >
                        {t.status === 'OCCUPIED' ? 'Có khách' : t.status === 'EMPTY' ? 'Trống' : t.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-kf-plum">
                      v{t.qrVersion}
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-2">
                      <Link
                        to={`/qr/${t.qrSecret}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 text-xs font-bold text-kf-orangeDark hover:underline"
                      >
                        Mở QR <ExternalLink className="w-3 h-3" />
                      </Link>
                      <button
                        onClick={() => rotateQr(t.id)}
                        className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-xl bg-kf-cream hover:bg-kf-creamDeep text-kf-ink transition"
                      >
                        <RotateCw className="w-3 h-3" /> Xoay QR
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab: Thực đơn */}
        {tab === 'menu' && (
          <div className="bg-white rounded-3xl shadow-card overflow-x-auto">
            <table className="w-full text-sm min-w-[540px]">
              <thead className="bg-kf-cream/70 text-kf-muted text-left">
                <tr>
                  <th className="px-5 py-3.5 font-bold">Món ăn</th>
                  <th className="px-5 py-3.5 font-bold">Danh mục</th>
                  <th className="px-5 py-3.5 font-bold text-right">Giá gốc</th>
                  <th className="px-5 py-3.5 font-bold">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-kf-creamDeep">
                {menuItems.map((m) => (
                  <tr key={m.id} className="hover:bg-kf-cream/30">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <FoodIcon name={m.name} imageUrl={m.imageUrl} size="sm" />
                        <span className="font-bold text-kf-ink">{m.name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-kf-muted">{m.categoryName || '—'}</td>
                    <td className="px-5 py-3.5 text-right font-extrabold text-kf-crimson tabular-nums">
                      {formatVnd(m.basePrice)}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                          m.available
                            ? 'bg-kf-green/15 text-kf-green'
                            : 'bg-kf-blush text-kf-crimson'
                        }`}
                      >
                        {m.available ? 'Đang bán' : 'Tạm ngưng'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab: Nhân viên */}
        {tab === 'users' && (
          <div className="bg-white rounded-3xl shadow-card overflow-x-auto">
            <table className="w-full text-sm min-w-[540px]">
              <thead className="bg-kf-cream/70 text-kf-muted text-left">
                <tr>
                  <th className="px-5 py-3.5 font-bold">Username</th>
                  <th className="px-5 py-3.5 font-bold">Họ tên</th>
                  <th className="px-5 py-3.5 font-bold">Vai trò</th>
                  <th className="px-5 py-3.5 font-bold">Chi nhánh</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-kf-creamDeep">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-kf-cream/30">
                    <td className="px-5 py-3.5 font-mono font-bold text-kf-plum">{u.username}</td>
                    <td className="px-5 py-3.5 font-bold text-kf-ink">{u.fullName}</td>
                    <td className="px-5 py-3.5">
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-kf-plum text-kf-amber">
                        {u.role}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-kf-muted">{u.branchName || 'Toàn chuỗi'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminDashboardPage;
