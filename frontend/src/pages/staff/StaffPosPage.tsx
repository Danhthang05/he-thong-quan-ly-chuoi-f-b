import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LogOut,
  ChefHat,
  RefreshCw,
  ShieldCheck,
  Menu,
  X,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';
import { apiFetch, formatVnd } from '../../api/client';
import { useAuth } from '../../hooks/useAuth';
import {
  Branch,
  DiningTable,
  Order,
  OrderStatus,
  PageResponse,
  Payment,
  TableSession,
} from '../../types/api';
import { FoodIcon } from '../../components/FoodIcon';
import { KitchenDisplay } from '../../components/kds/KitchenDisplay';

type StaffView = 'tables' | 'orders' | 'payments' | 'kds';

function formatElapsed(iso?: string): string {
  if (!iso) return 'vừa xong';
  const diffMin = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (diffMin < 1) return 'vừa xong';
  if (diffMin >= 15) return `${diffMin} phút, đang trễ`;
  return `${diffMin} phút`;
}

function getMinutes(iso?: string): number {
  if (!iso) return 0;
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
}

export const StaffPosPage: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const canUsePos = user?.role !== 'KITCHEN_STAFF';
  const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'BRANCH_MANAGER';

  const [view, setView] = useState<StaffView>(canUsePos ? 'tables' : 'kds');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchId, setBranchId] = useState<number | null>(user?.branchId ?? null);

  const [tables, setTables] = useState<DiningTable[]>([]);
  const [activeSessions, setActiveSessions] = useState<TableSession[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null);
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);

  const [kitchenOrders, setKitchenOrders] = useState<Order[]>([]);
  const [dismissedReadyIds, setDismissedReadyIds] = useState<number[]>([]);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    if (user?.branchId) {
      setBranchId(user.branchId);
      return;
    }
    apiFetch<PageResponse<Branch>>('/api/v1/branches?activeOnly=true&size=50')
      .then((res) => {
        setBranches(res.items);
        if (res.items.length > 0) setBranchId(res.items[0].id);
      })
      .catch(() => {});
  }, [user]);

  const refresh = async () => {
    if (!branchId) return;
    try {
      if (view === 'kds') {
        const orders = await apiFetch<Order[]>(
          `/api/v1/branches/${branchId}/kitchen/orders?includeDone=true`
        );
        setKitchenOrders(orders);
      } else {
        const [tbls, sess] = await Promise.all([
          apiFetch<DiningTable[]>(`/api/v1/branches/${branchId}/tables`),
          apiFetch<TableSession[]>(`/api/v1/branches/${branchId}/sessions/active`),
        ]);
        setTables(tbls);
        setActiveSessions(sess);
        setSelectedSessionId((prev) => {
          if (prev && sess.some((s) => s.id === prev)) return prev;
          const pending = sess.find((s) => s.status === 'PENDING_PAYMENT');
          return pending?.id ?? sess[0]?.id ?? null;
        });
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi tải dữ liệu');
    }
  };

  useEffect(() => {
    refresh();
  }, [branchId, view]);

  const selectedSession = useMemo(
    () => activeSessions.find((s) => s.id === selectedSessionId) || null,
    [activeSessions, selectedSessionId]
  );

  // Aggregate items in selected session so "2 × Phở bò" displays cleanly
  const aggregatedItems = useMemo(() => {
    if (!selectedSession) return [];
    const map = new Map<
      string,
      { name: string; quantity: number; lineTotal: number; options?: string }
    >();
    selectedSession.orders.forEach((o) => {
      if (o.status === 'CANCELLED') return;
      o.items.forEach((it) => {
        const optText = (it.selectedOptions || []).map((s) => s.optionLabel ?? s.optionName).filter(Boolean).join(', ');
        const name = it.itemName ?? it.itemNameSnapshot ?? `Món #${it.menuItemId}`;
        const key = `${name}|${optText}`;
        const existing = map.get(key);
        if (existing) {
          existing.quantity += it.quantity;
          existing.lineTotal += it.lineTotal;
        } else {
          map.set(key, {
            name,
            quantity: it.quantity,
            lineTotal: it.lineTotal,
            options: optText || undefined,
          });
        }
      });
    });
    return Array.from(map.values());
  }, [selectedSession]);

  const openSession = async (tableId: number) => {
    try {
      const sess = await apiFetch<TableSession>(`/api/v1/tables/${tableId}/sessions`, {
        method: 'POST',
        body: JSON.stringify({ guestCount: 2 }),
      });
      showToast(`Đã mở phiên cho Bàn ${sess.tableNumber}`);
      setSelectedSessionId(sess.id);
      setMobilePanelOpen(true);
      await refresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể mở bàn');
    }
  };

  const cancelSession = async (sessionId: number) => {
    try {
      await apiFetch(`/api/v1/sessions/${sessionId}/cancel`, { method: 'POST' });
      showToast('Đã hủy phiên bàn');
      setSelectedSessionId(null);
      setMobilePanelOpen(false);
      setPayment(null);
      await refresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể hủy phiên');
    }
  };

  const initiatePayment = async (sessionId: number, method: 'CASH' | 'VIETQR') => {
    try {
      const p = await apiFetch<Payment>(`/api/v1/sessions/${sessionId}/payments`, {
        method: 'POST',
        body: JSON.stringify({ paymentMethod: method }),
      });
      setPayment(p);
      showToast(`Đã tạo phiếu ${method === 'CASH' ? 'tiền mặt' : 'VietQR'}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể tạo thanh toán');
    }
  };

  const confirmCash = async (paymentId: number) => {
    try {
      await apiFetch(`/api/v1/payments/${paymentId}/confirm-cash`, { method: 'POST' });
      showToast('Đã xác nhận thu tiền mặt và đóng bàn!');
      setPayment(null);
      setSelectedSessionId(null);
      setMobilePanelOpen(false);
      await refresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xác nhận thất bại');
    }
  };

  const updateOrderStatus = async (orderId: number, status: OrderStatus) => {
    try {
      await apiFetch(`/api/v1/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      showToast(`Đã cập nhật đơn #${orderId}`);
      await refresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Cập nhật thất bại');
    }
  };

  const allSessionOrders = useMemo(() => {
    const list: { session: TableSession; order: Order }[] = [];
    activeSessions.forEach((s) => {
      s.orders.forEach((o) => list.push({ session: s, order: o }));
    });
    return list;
  }, [activeSessions]);

  const kdsNew = kitchenOrders.filter((o) => o.status === 'PENDING');
  const kdsCooking = kitchenOrders.filter((o) => o.status === 'COOKING');
  const kdsReady = kitchenOrders.filter(
    (o) => o.status === 'DONE' && !dismissedReadyIds.includes(o.id)
  );
  const activeKitchenCount = kdsNew.length + kdsCooking.length + kdsReady.length;

  const navItems: { id: StaffView; label: string; show: boolean }[] = [
    { id: 'tables', label: 'Sơ đồ bàn', show: canUsePos },
    { id: 'orders', label: 'Đơn hàng', show: canUsePos },
    { id: 'payments', label: 'Thanh toán', show: canUsePos },
    { id: 'kds', label: 'Bếp và bar', show: true },
  ];

  const handleNav = (id: StaffView) => {
    setView(id);
    setDrawerOpen(false);
  };

  const renderSidebarContent = () => (
    <>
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
        {navItems
          .filter((n) => n.show)
          .map((item) => {
            const active = view === item.id;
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
        {branches.length > 0 && (
          <select
            value={branchId ?? ''}
            onChange={(e) => setBranchId(Number(e.target.value))}
            className="w-full text-xs font-semibold rounded-xl px-3 py-2 bg-kf-plumSoft text-white border border-white/15 mb-2"
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id} className="text-kf-ink bg-white">
                {b.name}
              </option>
            ))}
          </select>
        )}

        {isAdmin && (
          <Link
            to="/admin"
            className="w-full flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium text-kf-amber hover:bg-kf-plumSoft transition"
          >
            <ShieldCheck className="w-4 h-4" /> Trang Quản trị
          </Link>
        )}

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
    </>
  );

  const renderRightBillPanel = () => {
    if (!selectedSession) {
      return (
        <div className="h-full flex flex-col items-center justify-center text-center p-6 text-kf-muted">
          <p className="text-sm font-semibold">
            Chọn một bàn đang có khách để xem hóa đơn và thanh toán.
          </p>
        </div>
      );
    }
    const tableInfo = tables.find((t) => t.id === selectedSession.tableId);
    return (
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="flex items-start justify-between gap-2 pb-4 border-b border-kf-creamDeep">
          <div>
            <h2 className="text-base font-extrabold text-kf-crimson">
              Bàn {selectedSession.tableNumber},{' '}
              {selectedSession.status === 'PENDING_PAYMENT'
                ? 'chờ thanh toán'
                : 'phiên đang mở'}
            </h2>
            {tableInfo?.qrSecret && (
              <Link
                to={`/qr/${tableInfo.qrSecret}`}
                target="_blank"
                className="inline-flex items-center gap-1 text-xs font-semibold text-kf-muted hover:text-kf-orange mt-1"
              >
                Mở menu QR khách <ExternalLink className="w-3 h-3" />
              </Link>
            )}
          </div>
          <button
            onClick={() => setMobilePanelOpen(false)}
            className="lg:hidden p-1.5 rounded-xl bg-kf-cream text-kf-ink"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Ordered Items List */}
        <div className="flex-1 overflow-y-auto py-3 space-y-3">
          {aggregatedItems.length === 0 ? (
            <div className="py-10 text-center text-sm text-kf-muted">
              Khách chưa gọi món nào.
            </div>
          ) : (
            aggregatedItems.map((it, idx) => (
              <div key={idx} className="flex items-center gap-3">
                <FoodIcon name={it.name} size="sm" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-kf-ink truncate">
                    {it.quantity} × {it.name}
                  </div>
                  {it.options && (
                    <div className="text-[11px] text-kf-muted truncate">{it.options}</div>
                  )}
                </div>
                <div className="text-sm font-extrabold text-kf-ink tabular-nums shrink-0">
                  {formatVnd(it.lineTotal)}
                </div>
              </div>
            ))
          )}

          {/* Active Payment QR/Confirm box */}
          {payment && payment.sessionId === selectedSession.id && (
            <div className="mt-3 p-4 rounded-2xl bg-kf-cream border border-kf-creamDeep text-center space-y-2.5">
              <div className="text-xs font-extrabold text-kf-ink">
                Phiếu {payment.paymentReference} ({payment.paymentMethod})
              </div>
              {payment.vietqrPayload && (
                <img
                  src={payment.vietqrPayload}
                  alt="VietQR"
                  className="w-44 mx-auto rounded-xl border border-white shadow-sm"
                />
              )}
              {payment.paymentMethod === 'CASH' ? (
                <button
                  onClick={() => confirmCash(payment.id)}
                  className="w-full py-2.5 rounded-xl bg-kf-plum text-kf-amber text-xs font-extrabold hover:bg-kf-plumSoft transition flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" /> Xác nhận đã thu đủ tiền mặt
                </button>
              ) : (
                <p className="text-[11px] text-kf-green font-semibold">
                  Chờ khách quét mã ngân hàng...
                </p>
              )}
            </div>
          )}
        </div>

        {/* Sticky Bottom Total & 3 Action Buttons matching wireframe */}
        <div className="pt-4 border-t border-kf-creamDeep space-y-2.5">
          <div className="flex items-baseline justify-between mb-2">
            <span className="text-base font-extrabold text-kf-crimson">Tổng</span>
            <span className="text-2xl font-extrabold text-kf-crimson tabular-nums">
              {formatVnd(selectedSession.totalAmount)}
            </span>
          </div>

          <button
            onClick={() => initiatePayment(selectedSession.id, 'CASH')}
            className="w-full py-3 rounded-xl bg-kf-green hover:bg-kf-greenDark text-white font-extrabold text-sm transition shadow-sm"
          >
            Thu tiền mặt
          </button>
          <button
            onClick={() => initiatePayment(selectedSession.id, 'VIETQR')}
            className="w-full py-3 rounded-xl bg-kf-orange hover:bg-kf-orangeDark text-white font-extrabold text-sm transition shadow-sm"
          >
            Tạo mã VietQR
          </button>
          <button
            onClick={() => cancelSession(selectedSession.id)}
            className="w-full py-2.5 rounded-xl bg-kf-blush hover:bg-kf-crimson/15 text-kf-crimson font-extrabold text-sm transition"
          >
            Hủy phiên bàn
          </button>
        </div>
      </div>
    );
  };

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

      {/* Dark Plum Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-56 bg-kf-plum text-white flex flex-col shrink-0 transition-transform duration-200 ${
          drawerOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {renderSidebarContent()}
      </aside>

      {/* Main Content */}
      {view === 'kds' ? (
        <KitchenDisplay branchId={branchId} onOpenDrawer={() => setDrawerOpen(true)} />
      ) : (
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar (Mobile hamburger + title + cashier name) */}
        <header className="px-4 sm:px-6 pt-4 pb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-white text-kf-ink shadow-card"
              aria-label="Mở menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-xl sm:text-2xl font-extrabold text-kf-ink truncate">
              {view === 'tables' && 'Sơ đồ bàn'}
              {view === 'orders' && 'Đơn hàng đang mở'}
              {view === 'payments' && 'Thanh toán'}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline text-xs font-semibold text-kf-muted">
              Thu ngân: <span className="text-kf-ink font-bold">{user?.username}</span>
            </span>
            <button
              onClick={refresh}
              className="p-2 rounded-xl bg-white hover:bg-kf-creamDeep text-kf-ink shadow-card transition"
              title="Làm mới"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Body */}
        {view === 'tables' && (
          <div className="flex-1 flex flex-col lg:flex-row min-h-0">
            {/* Table Grid Area */}
            <main className="flex-1 px-4 sm:px-6 pb-8 pt-2">
              {tables.length === 0 ? (
                <div className="bg-white rounded-3xl p-10 text-center text-kf-muted text-sm shadow-card">
                  Chưa có bàn ăn nào trong chi nhánh này.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5">
                  {tables.map((t) => {
                    const session = activeSessions.find((s) => s.tableId === t.id);
                    const isSelected = session && selectedSessionId === session.id;
                    const isPendingPay = session?.status === 'PENDING_PAYMENT';
                    const isOccupied = Boolean(session && !isPendingPay);

                    let cardClass = 'bg-white text-kf-ink border-transparent hover:border-kf-orange/40';
                    if (isOccupied) {
                      cardClass = 'bg-kf-green text-white border-transparent hover:bg-kf-greenDark';
                    }
                    if (isPendingPay) {
                      cardClass = 'bg-kf-amber text-kf-ink border-kf-crimson';
                    }

                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          if (session) {
                            setSelectedSessionId(session.id);
                            setMobilePanelOpen(true);
                          } else {
                            openSession(t.id);
                          }
                        }}
                        className={`text-left rounded-2xl p-4 sm:p-5 border-[3px] shadow-card transition flex flex-col justify-between min-h-[112px] ${cardClass} ${
                          isSelected && !isPendingPay ? 'ring-2 ring-kf-crimson ring-offset-2 ring-offset-kf-cream' : ''
                        }`}
                      >
                        <div className="text-lg font-extrabold leading-tight">
                          Bàn {t.tableNumber}
                        </div>
                        <div className="mt-2">
                          {isPendingPay && session ? (
                            <>
                              <div className="text-xs font-bold opacity-90">Chờ thanh toán</div>
                              <div className="text-sm font-extrabold tabular-nums">
                                {formatVnd(session.totalAmount)}
                              </div>
                            </>
                          ) : isOccupied && session ? (
                            <>
                              <div className="text-xs font-bold opacity-90">Có khách</div>
                              <div className="text-xs font-bold opacity-90">
                                {getMinutes(session.openedAt)} phút
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="text-xs font-semibold text-kf-muted">Trống</div>
                              <div className="text-xs font-semibold text-kf-muted">
                                {t.capacity} chỗ
                              </div>
                            </>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </main>

            {/* Desktop Right Bill Panel */}
            <aside className="hidden lg:flex lg:flex-col w-80 xl:w-96 bg-white shadow-lift p-5 shrink-0 -mt-14">
              {renderRightBillPanel()}
            </aside>

            {/* Mobile Bill Bottom Sheet / Drawer */}
            {mobilePanelOpen && selectedSession && (
              <div className="lg:hidden fixed inset-0 bg-kf-plum/50 z-40 flex items-end justify-center">
                <div className="bg-white w-full max-w-md rounded-t-3xl max-h-[85vh] p-5 flex flex-col shadow-lift">
                  {renderRightBillPanel()}
                </div>
              </div>
            )}
          </div>
        )}

        {view === 'orders' && (
          <main className="flex-1 px-4 sm:px-6 pb-8 pt-2">
            {allSessionOrders.length === 0 ? (
              <div className="bg-white rounded-3xl p-10 text-center text-kf-muted text-sm shadow-card">
                Hiện chưa có đơn hàng nào trong các phiên đang mở.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {allSessionOrders.map(({ session, order }) => (
                  <div key={order.id} className="bg-white rounded-2xl p-4 shadow-card space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-extrabold text-kf-ink">Bàn {session.tableNumber}</span>
                        <span className="text-xs text-kf-muted ml-2">#{order.id} • Lượt {order.roundNo}</span>
                      </div>
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                          order.status === 'PENDING'
                            ? 'bg-kf-blush text-kf-crimson'
                            : order.status === 'COOKING'
                            ? 'bg-kf-orange/15 text-kf-orangeDark'
                            : 'bg-kf-green/15 text-kf-green'
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>
                    <div className="divide-y divide-kf-creamDeep">
                      {order.items.map((it) => (
                        <div key={it.id} className="py-2 flex items-center justify-between text-sm">
                          <span className="font-semibold text-kf-ink">
                            {it.quantity} × {it.itemNameSnapshot}
                          </span>
                          <span className="font-bold text-kf-muted tabular-nums">
                            {formatVnd(it.lineTotal)}
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="pt-2 border-t border-kf-creamDeep flex justify-between font-extrabold text-sm">
                      <span>Tổng lượt</span>
                      <span className="text-kf-crimson tabular-nums">{formatVnd(order.totalAmount)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </main>
        )}

        {view === 'payments' && (
          <main className="flex-1 px-4 sm:px-6 pb-8 pt-2">
            {activeSessions.length === 0 ? (
              <div className="bg-white rounded-3xl p-10 text-center text-kf-muted text-sm shadow-card">
                Không có phiên bàn nào đang chờ thanh toán.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {activeSessions.map((sess) => (
                  <div
                    key={sess.id}
                    className={`bg-white rounded-2xl p-5 shadow-card border-2 flex flex-col gap-3 ${
                      sess.status === 'PENDING_PAYMENT'
                        ? 'border-kf-crimson bg-kf-amber/20'
                        : 'border-transparent'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-extrabold text-kf-ink">Bàn {sess.tableNumber}</span>
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                          sess.status === 'PENDING_PAYMENT'
                            ? 'bg-kf-amber text-kf-ink'
                            : 'bg-kf-green/15 text-kf-green'
                        }`}
                      >
                        {sess.status === 'PENDING_PAYMENT' ? 'Chờ thanh toán' : 'Đang mở'}
                      </span>
                    </div>
                    <div className="text-2xl font-extrabold text-kf-crimson tabular-nums">
                      {formatVnd(sess.totalAmount)}
                    </div>
                    <button
                      onClick={() => {
                        setSelectedSessionId(sess.id);
                        setView('tables');
                        setMobilePanelOpen(true);
                      }}
                      className="w-full py-2.5 rounded-xl bg-kf-green hover:bg-kf-greenDark text-white font-extrabold text-sm transition"
                    >
                      Mở chi tiết thanh toán
                    </button>
                  </div>
                ))}
              </div>
            )}
          </main>
        )}
      </div>
      )}
    </div>
  );
};

export default StaffPosPage;
