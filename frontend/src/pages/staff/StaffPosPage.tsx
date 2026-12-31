import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Client } from '@stomp/stompjs';
import {
  LogOut,
  RefreshCw,
  ShieldCheck,
  Menu,
  X,
  ExternalLink,
  CheckCircle2,
  LayoutGrid,
  ClipboardList,
  CreditCard,
  ChefHat,
  Users,
  Clock,
  BellRing,
  Wifi,
  WifiOff,
  Plus,
  Minus,
} from 'lucide-react';
import { apiFetch, formatVnd, getStoredToken } from '../../api/client';
import { useAuth } from '../../hooks/useAuth';
import {
  Branch,
  DiningTable,
  Order,
  PageResponse,
  Payment,
  StaffCallAlert,
  TableSession,
  getPaymentQrUrl,
  getSessionTotal,
  getTableDisplay,
} from '../../types/api';
import { FoodIcon } from '../../components/FoodIcon';
import { KitchenDisplay } from '../../components/kds/KitchenDisplay';
import { ROLE_META } from '../../utils/rbac';
import { APP_IMAGES } from '../../utils/foodImages';

type StaffView = 'tables' | 'orders' | 'payments' | 'kds';

const ORDER_STATUS_VI: Record<string, { label: string; cls: string }> = {
  PENDING: { label: 'Chờ bếp', cls: 'bg-kf-blush text-kf-crimson' },
  COOKING: { label: 'Đang làm', cls: 'bg-kf-orange/15 text-kf-orangeDark' },
  DONE: { label: 'Hoàn thành', cls: 'bg-kf-green/15 text-kf-green' },
  CANCELLED: { label: 'Đã hủy', cls: 'bg-slate-200 text-slate-600' },
};

function getMinutes(iso?: string): number {
  if (!iso) return 0;
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
}

function playBellSound() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    [784, 1046.5, 1318.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.12);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + i * 0.12 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.12 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.12);
      osc.stop(ctx.currentTime + i * 0.12 + 0.3);
    });
  } catch {
    // ignore autoplay restriction
  }
}

export const StaffPosPage: React.FC = () => {
  const { user, hasPermission, logout } = useAuth();
  const navigate = useNavigate();

  const canUsePos = hasPermission('SESSION_VIEW');
  const canPay = hasPermission('PAYMENT_MANAGE');
  const canViewAdmin = hasPermission('REPORT_VIEW') || hasPermission('USER_VIEW');

  const [view, setView] = useState<StaffView>(canUsePos ? 'tables' : 'kds');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchId, setBranchId] = useState<number | null>(user?.branchId ?? null);

  const [tables, setTables] = useState<DiningTable[]>([]);
  const [activeSessions, setActiveSessions] = useState<TableSession[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null);
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);
  const [openTableModal, setOpenTableModal] = useState<DiningTable | null>(null);
  const [guestCountInput, setGuestCountInput] = useState(2);

  const [wsConnected, setWsConnected] = useState(false);
  const [staffCalls, setStaffCalls] = useState<StaffCallAlert[]>([]);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const clientRef = useRef<Client | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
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
    if (!branchId || view === 'kds') return;
    try {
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
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi tải dữ liệu');
    }
  };

  useEffect(() => {
    refresh();
  }, [branchId, view]);

  // Real-time STOMP connection for Cashier POS (auto-refresh orders & call-staff alerts)
  useEffect(() => {
    if (!branchId || !canUsePos) return;
    const token = getStoredToken() || '';
    const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const client = new Client({
      brokerURL: `${protocol}://${window.location.host}/ws`,
      connectHeaders: token ? { Authorization: `Bearer ${token}` } : {},
      reconnectDelay: 3500,
      onConnect: () => {
        setWsConnected(true);
        client.subscribe(`/topic/branch/${branchId}/cashier`, (frame) => {
          try {
            const event = JSON.parse(frame.body);
            if (event?.type === 'STAFF_CALLED' && event.payload) {
              const alert: StaffCallAlert = event.payload;
              setStaffCalls((prev) => {
                const filtered = prev.filter((a) => a.tableId !== alert.tableId);
                return [alert, ...filtered];
              });
              playBellSound();
              showToast(`🔔 ${alert.tableName || alert.tableCode}: ${alert.reason}`);
              return;
            }
            if (
              event?.type === 'SESSION_OPENED' ||
              event?.type === 'SESSION_CLOSED' ||
              event?.type === 'ORDER_CREATED' ||
              event?.type === 'ORDER_STATUS_UPDATED' ||
              event?.type === 'PAYMENT_CONFIRMED'
            ) {
              refresh();
            }
          } catch {
            // ignore malformed frame
          }
        });
      },
      onWebSocketClose: () => setWsConnected(false),
      onStompError: () => setWsConnected(false),
      onDisconnect: () => setWsConnected(false),
    });
    clientRef.current = client;
    client.activate();
    return () => {
      clientRef.current = null;
      client.deactivate();
    };
  }, [branchId, canUsePos]);

  const selectedSession = useMemo(
    () => activeSessions.find((s) => s.id === selectedSessionId) || null,
    [activeSessions, selectedSessionId]
  );

  const floorStats = useMemo(() => {
    const pendingPay = activeSessions.filter((s) => s.status === 'PENDING_PAYMENT').length;
    const occupied = activeSessions.length - pendingPay;
    const empty = Math.max(0, tables.length - activeSessions.length);
    return { empty, occupied, pendingPay };
  }, [tables.length, activeSessions]);

  const aggregatedItems = useMemo(() => {
    if (!selectedSession) return [];
    const map = new Map<
      string,
      { name: string; quantity: number; lineTotal: number; options?: string }
    >();
    selectedSession.orders.forEach((o) => {
      if (o.status === 'CANCELLED') return;
      o.items.forEach((it) => {
        const optText = (it.selectedOptions || [])
          .map((s) => s.optionLabel ?? s.optionName)
          .filter(Boolean)
          .join(', ');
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

  const openSession = async (tableId: number, guests = 2) => {
    if (!hasPermission('SESSION_MANAGE')) {
      showToast('Bạn không có quyền mở phiên bàn');
      return;
    }
    try {
      const sess = await apiFetch<TableSession>(`/api/v1/tables/${tableId}/sessions`, {
        method: 'POST',
        body: JSON.stringify({ guestCount: guests }),
      });
      showToast(`Đã mở phiên cho ${getTableDisplay(sess)} (${guests} khách)`);
      setOpenTableModal(null);
      setSelectedSessionId(sess.id);
      setMobilePanelOpen(true);
      await refresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể mở bàn');
    }
  };

  const cancelSession = async (sessionId: number) => {
    if (!hasPermission('SESSION_MANAGE')) {
      showToast('Bạn không có quyền hủy phiên bàn');
      return;
    }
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
    if (!canPay) {
      showToast('Bạn không có quyền thanh toán');
      return;
    }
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

  const allSessionOrders = useMemo(() => {
    const list: { session: TableSession; order: Order }[] = [];
    activeSessions.forEach((s) => {
      s.orders.forEach((o) => list.push({ session: s, order: o }));
    });
    return list;
  }, [activeSessions]);

  const navItems: {
    id: StaffView;
    label: string;
    icon: React.FC<{ className?: string }>;
    show: boolean;
  }[] = [
    { id: 'tables', label: 'Sơ đồ bàn', icon: LayoutGrid, show: canUsePos },
    { id: 'orders', label: 'Đơn hàng', icon: ClipboardList, show: canUsePos },
    { id: 'payments', label: 'Thanh toán', icon: CreditCard, show: canPay },
    { id: 'kds', label: 'Bếp và bar (KDS)', icon: ChefHat, show: hasPermission('ORDER_VIEW') },
  ];

  const handleNav = (id: StaffView) => {
    setView(id);
    setDrawerOpen(false);
  };

  const roleMeta = user ? ROLE_META[user.role] : null;
  const activeQrUrl = getPaymentQrUrl(payment);

  const renderSidebarContent = () => (
    <>
      <div className="px-5 pt-6 pb-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-kf-amber to-kf-orange text-kf-plum font-black text-xs flex items-center justify-center shadow-sm">
            KF
          </div>
          <span className="text-xl font-extrabold text-kf-amber tracking-tight">KafeFlow</span>
        </div>
        <button
          onClick={() => setDrawerOpen(false)}
          className="lg:hidden p-1 rounded-lg text-white/70 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* User Profile Card */}
      {user && roleMeta && (
        <div className="mx-3 mb-4 p-3 rounded-2xl bg-kf-plumSoft/90 border border-white/10 space-y-1.5">
          <div className="text-sm font-extrabold text-white truncate">{user.fullName}</div>
          <span className={`inline-block text-[10px] font-extrabold px-2 py-0.5 rounded-full ${roleMeta.badgeClass}`}>
            {roleMeta.shortLabel}
          </span>
          {user.branchName && (
            <div className="text-[11px] text-white/75 truncate">{user.branchName}</div>
          )}
        </div>
      )}

      <nav className="flex-1 px-3 space-y-1.5">
        {navItems
          .filter((n) => n.show)
          .map((item) => {
            const active = view === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center gap-2.5 text-left px-3.5 py-2.5 rounded-xl text-sm font-bold transition kf-btn-press ${
                  active
                    ? 'bg-kf-orange text-white shadow-sm'
                    : 'text-white/85 hover:bg-kf-plumSoft hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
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

        {canViewAdmin && (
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
        <div className="h-full flex flex-col items-center justify-center text-center p-6 text-kf-muted space-y-3">
          <img
            src={APP_IMAGES.flowQrDining}
            alt="POS"
            className="w-36 h-24 rounded-2xl object-cover opacity-80 shadow-sm"
          />
          <p className="text-sm font-semibold">
            Chọn một bàn đang có khách để xem hóa đơn, theo dõi món và thanh toán.
          </p>
        </div>
      );
    }
    const tableInfo = tables.find((t) => t.id === selectedSession.tableId);
    const total = getSessionTotal(selectedSession);
    return (
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="flex items-start justify-between gap-2 pb-4 border-b border-kf-creamDeep">
          <div>
            <h2 className="text-base font-extrabold text-kf-crimson">
              {getTableDisplay(selectedSession)}
            </h2>
            <p className="text-xs text-kf-muted font-semibold mt-0.5">
              {selectedSession.status === 'PENDING_PAYMENT'
                ? 'Chờ thanh toán'
                : 'Phiên đang mở'}{' '}
              • {selectedSession.guestCount} khách • {getMinutes(selectedSession.openedAt)} phút
            </p>
            {tableInfo?.qrSecret && (
              <Link
                to={`/qr/${tableInfo.qrSecret}`}
                target="_blank"
                className="inline-flex items-center gap-1 text-xs font-bold text-kf-orangeDark hover:underline mt-1"
              >
                Mở menu QR của bàn này <ExternalLink className="w-3 h-3" />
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
              <div key={idx} className="flex items-center gap-3 animate-fade-in">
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
            <div className="mt-3 p-4 rounded-2xl bg-kf-cream border border-kf-creamDeep text-center space-y-2.5 animate-scale-in">
              <div className="text-xs font-extrabold text-kf-ink">
                Phiếu {payment.paymentReference} ({payment.paymentMethod})
              </div>
              {activeQrUrl && (
                <img
                  src={activeQrUrl}
                  alt="VietQR"
                  className="w-44 mx-auto rounded-xl border border-white shadow-sm"
                />
              )}
              {payment.paymentMethod === 'CASH' ? (
                <button
                  onClick={() => confirmCash(payment.id)}
                  className="w-full py-2.5 rounded-xl bg-kf-plum text-kf-amber text-xs font-extrabold hover:bg-kf-plumSoft transition flex items-center justify-center gap-1.5 kf-btn-press"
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

        {/* Sticky Bottom Total & Action Buttons */}
        <div className="pt-4 border-t border-kf-creamDeep space-y-2.5">
          <div className="flex items-baseline justify-between mb-2">
            <span className="text-base font-extrabold text-kf-crimson">Tổng cộng</span>
            <span className="text-2xl font-extrabold text-kf-crimson tabular-nums">
              {formatVnd(total)}
            </span>
          </div>

          {canPay && (
            <>
              <button
                onClick={() => initiatePayment(selectedSession.id, 'CASH')}
                className="w-full py-3 rounded-xl bg-kf-green hover:bg-kf-greenDark text-white font-extrabold text-sm transition shadow-sm kf-btn-press"
              >
                Thu tiền mặt
              </button>
              <button
                onClick={() => initiatePayment(selectedSession.id, 'VIETQR')}
                className="w-full py-3 rounded-xl bg-kf-orange hover:bg-kf-orangeDark text-white font-extrabold text-sm transition shadow-sm kf-btn-press"
              >
                Tạo mã VietQR
              </button>
            </>
          )}
          {hasPermission('SESSION_MANAGE') && (
            <button
              onClick={() => cancelSession(selectedSession.id)}
              className="w-full py-2.5 rounded-xl bg-kf-blush hover:bg-kf-crimson/15 text-kf-crimson font-extrabold text-sm transition kf-btn-press"
            >
              Hủy phiên bàn
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-kf-cream flex">
      {toast && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 lg:left-auto lg:translate-x-0 lg:right-4 z-50 bg-kf-plum text-white text-sm font-semibold px-5 py-2.5 rounded-full shadow-lift animate-scale-in">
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
        className={`fixed lg:static inset-y-0 left-0 z-50 w-60 bg-kf-plum text-white flex flex-col shrink-0 transition-transform duration-200 ${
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
          {/* Atmospheric POS Banner */}
          <div className="relative h-24 sm:h-28 overflow-hidden shrink-0">
            <img
              src={APP_IMAGES.heroRestaurant}
              alt="Không gian nhà hàng KafeFlow"
              className="w-full h-full object-cover animate-ken-burns"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-kf-plum/95 via-kf-plum/75 to-kf-crimson/45" />
            <div className="relative z-10 h-full px-4 sm:px-6 flex items-center justify-between gap-3 text-white">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  onClick={() => setDrawerOpen(true)}
                  className="lg:hidden p-2 rounded-xl bg-white/15 kf-glass text-white"
                  aria-label="Mở menu"
                >
                  <Menu className="w-5 h-5" />
                </button>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-kf-amber">
                      Point of Sale
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        wsConnected
                          ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                          : 'bg-white/15 text-white/75'
                      }`}
                    >
                      {wsConnected ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                      {wsConnected ? 'Trực tiếp' : 'Offline'}
                    </span>
                  </div>
                  <h1 className="text-xl sm:text-2xl font-extrabold leading-tight truncate">
                    {view === 'tables' && 'Sơ đồ bàn POS'}
                    {view === 'orders' && 'Đơn hàng đang mở'}
                    {view === 'payments' && 'Thanh toán hóa đơn'}
                  </h1>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {view === 'tables' && (
                  <div className="hidden md:flex items-center gap-2 text-xs font-bold">
                    <span className="px-2.5 py-1 rounded-full bg-white/15 kf-glass">
                      Trống: {floorStats.empty}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-kf-green text-white">
                      Có khách: {floorStats.occupied}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-kf-amber text-kf-ink">
                      Chờ TT: {floorStats.pendingPay}
                    </span>
                  </div>
                )}
                <button
                  onClick={refresh}
                  className="p-2 rounded-xl bg-white/15 hover:bg-white/25 kf-glass border border-white/20 text-white transition kf-btn-press"
                  title="Làm mới"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Live Customer Call-Staff Alert Bar */}
          {staffCalls.length > 0 && (
            <div className="bg-gradient-to-r from-amber-400 to-kf-orange text-kf-ink px-4 sm:px-6 py-2.5 flex items-center gap-3 flex-wrap shadow-sm animate-fade-in">
              <div className="flex items-center gap-1.5 font-extrabold text-sm">
                <BellRing className="w-4 h-4 animate-bounce" />
                Khách gọi hỗ trợ:
              </div>
              <div className="flex items-center gap-2 flex-wrap flex-1">
                {staffCalls.map((alert) => (
                  <div
                    key={alert.tableId}
                    className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/90 text-xs font-bold shadow-sm"
                  >
                    <span className="text-kf-crimson">{alert.tableName || alert.tableCode}:</span>
                    <span>{alert.reason}</span>
                    <button
                      onClick={() =>
                        setStaffCalls((prev) => prev.filter((a) => a.tableId !== alert.tableId))
                      }
                      className="text-kf-muted hover:text-kf-crimson"
                      title="Đã hỗ trợ"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Body */}
          {view === 'tables' && (
            <div className="flex-1 flex flex-col lg:flex-row min-h-0">
              <main className="flex-1 px-4 sm:px-6 pb-8 pt-5">
                {tables.length === 0 ? (
                  <div className="bg-white rounded-3xl p-10 text-center text-kf-muted text-sm shadow-card">
                    Chưa có bàn ăn nào trong chi nhánh này.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5">
                    {tables.map((t, idx) => {
                      const session = activeSessions.find((s) => s.tableId === t.id);
                      const calling = staffCalls.some((a) => a.tableId === t.id);
                      const isSelected = session && selectedSessionId === session.id;
                      const isPendingPay = session?.status === 'PENDING_PAYMENT';
                      const isOccupied = Boolean(session && !isPendingPay);
                      const sessTotal = getSessionTotal(session);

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
                          style={{ animationDelay: `${Math.min(idx * 35, 280)}ms` }}
                          onClick={() => {
                            if (session) {
                              setSelectedSessionId(session.id);
                              setMobilePanelOpen(true);
                            } else {
                              setGuestCountInput(Math.min(2, t.capacity));
                              setOpenTableModal(t);
                            }
                          }}
                          className={`relative text-left rounded-2xl p-4 sm:p-5 border-[3px] shadow-card kf-card-hover flex flex-col justify-between min-h-[128px] animate-fade-up ${cardClass} ${
                            isSelected && !isPendingPay
                              ? 'ring-2 ring-kf-crimson ring-offset-2 ring-offset-kf-cream'
                              : ''
                          } ${calling ? 'animate-pulse-ring border-kf-orange' : ''}`}
                        >
                          {calling && (
                            <span className="absolute -top-2.5 -right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-kf-crimson text-white text-[10px] font-extrabold shadow-sm">
                              <BellRing className="w-3 h-3" /> Gọi NV
                            </span>
                          )}
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-lg font-extrabold leading-tight">
                                {t.tableCode || t.tableNumber}
                              </div>
                              {t.tableName && (
                                <div className={`text-[11px] font-medium truncate mt-0.5 ${isOccupied ? 'text-white/80' : 'text-kf-muted'}`}>
                                  {t.tableName}
                                </div>
                              )}
                            </div>
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                                isOccupied
                                  ? 'bg-white/20 text-white'
                                  : isPendingPay
                                  ? 'bg-kf-crimson/15 text-kf-crimson'
                                  : 'bg-kf-cream text-kf-muted'
                              }`}
                            >
                              <Users className="w-3 h-3" /> {t.capacity}
                            </span>
                          </div>

                          <div className="mt-3">
                            {isPendingPay && session ? (
                              <>
                                <div className="text-xs font-bold opacity-90">Chờ thanh toán</div>
                                <div className="text-sm font-extrabold tabular-nums">
                                  {formatVnd(sessTotal)}
                                </div>
                              </>
                            ) : isOccupied && session ? (
                              <div className="flex items-center justify-between text-xs font-bold opacity-95">
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="w-3.5 h-3.5" /> {getMinutes(session.openedAt)}p
                                </span>
                                <span className="tabular-nums">{formatVnd(sessTotal)}</span>
                              </div>
                            ) : (
                              <div className="text-xs font-semibold text-kf-muted">
                                Bàn trống • Chạm để mở
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </main>

              {/* Desktop Right Bill Panel */}
              <aside className="hidden lg:flex lg:flex-col w-80 xl:w-96 bg-white shadow-lift p-5 shrink-0">
                {renderRightBillPanel()}
              </aside>

              {/* Mobile Bill Bottom Sheet */}
              {mobilePanelOpen && selectedSession && (
                <div className="lg:hidden fixed inset-0 bg-kf-plum/50 kf-glass z-40 flex items-end justify-center">
                  <div className="bg-white w-full max-w-md rounded-t-3xl max-h-[85vh] p-5 flex flex-col shadow-lift animate-slide-up">
                    {renderRightBillPanel()}
                  </div>
                </div>
              )}
            </div>
          )}

          {view === 'orders' && (
            <main className="flex-1 px-4 sm:px-6 pb-8 pt-5">
              {allSessionOrders.length === 0 ? (
                <div className="bg-white rounded-3xl p-10 text-center text-kf-muted text-sm shadow-card">
                  Hiện chưa có đơn hàng nào trong các phiên đang mở.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {allSessionOrders.map(({ session, order }) => {
                    const st = ORDER_STATUS_VI[order.status] || {
                      label: order.status,
                      cls: 'bg-kf-cream text-kf-ink',
                    };
                    return (
                      <div key={order.id} className="bg-white rounded-2xl p-4 shadow-card kf-card-hover space-y-3 animate-fade-up">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <span className="font-extrabold text-kf-ink">
                              {getTableDisplay(session)}
                            </span>
                            <span className="text-xs text-kf-muted ml-2">
                              #{order.orderNumber || order.id}
                            </span>
                          </div>
                          <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${st.cls}`}>
                            {st.label}
                          </span>
                        </div>
                        <div className="divide-y divide-kf-creamDeep">
                          {order.items.map((it) => {
                            const name = it.itemName || it.itemNameSnapshot || `Món #${it.menuItemId}`;
                            return (
                              <div key={it.id} className="py-2 flex items-center justify-between gap-2 text-sm">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <FoodIcon name={name} size="sm" />
                                  <span className="font-semibold text-kf-ink truncate">
                                    {it.quantity} × {name}
                                  </span>
                                </div>
                                <span className="font-bold text-kf-muted tabular-nums shrink-0">
                                  {formatVnd(it.lineTotal)}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                        <div className="pt-2 border-t border-kf-creamDeep flex justify-between font-extrabold text-sm">
                          <span>Tổng lượt</span>
                          <span className="text-kf-crimson tabular-nums">{formatVnd(order.totalAmount)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </main>
          )}

          {view === 'payments' && (
            <main className="flex-1 px-4 sm:px-6 pb-8 pt-5">
              {activeSessions.length === 0 ? (
                <div className="bg-white rounded-3xl p-10 text-center text-kf-muted text-sm shadow-card">
                  Không có phiên bàn nào đang chờ thanh toán.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {activeSessions.map((sess) => (
                    <div
                      key={sess.id}
                      className={`bg-white rounded-2xl p-5 shadow-card kf-card-hover border-2 flex flex-col gap-3 animate-fade-up ${
                        sess.status === 'PENDING_PAYMENT'
                          ? 'border-kf-crimson bg-kf-amber/20'
                          : 'border-transparent'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-extrabold text-kf-ink">
                          {getTableDisplay(sess)}
                        </span>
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
                        {formatVnd(getSessionTotal(sess))}
                      </div>
                      <button
                        onClick={() => {
                          setSelectedSessionId(sess.id);
                          setView('tables');
                          setMobilePanelOpen(true);
                        }}
                        className="w-full py-2.5 rounded-xl bg-kf-green hover:bg-kf-greenDark text-white font-extrabold text-sm transition kf-btn-press"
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

      {/* Open Table Guest Count Modal */}
      {openTableModal && (
        <div
          className="fixed inset-0 bg-kf-plum/55 kf-glass z-50 flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setOpenTableModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl p-6 max-w-xs w-full shadow-lift space-y-4 animate-scale-in text-center"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-kf-ink">
                Mở {openTableModal.tableName || openTableModal.tableCode}
              </h3>
              <button
                onClick={() => setOpenTableModal(null)}
                className="p-1.5 rounded-xl bg-kf-cream text-kf-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-kf-muted">
              Chọn số lượng khách (sức chứa tối đa {openTableModal.capacity} người)
            </p>
            <div className="flex items-center justify-center gap-4">
              <button
                onClick={() => setGuestCountInput((g) => Math.max(1, g - 1))}
                className="w-10 h-10 rounded-xl bg-kf-cream hover:bg-kf-creamDeep flex items-center justify-center kf-btn-press"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="text-3xl font-extrabold text-kf-plum tabular-nums w-12">
                {guestCountInput}
              </span>
              <button
                onClick={() =>
                  setGuestCountInput((g) => Math.min(openTableModal.capacity, g + 1))
                }
                className="w-10 h-10 rounded-xl bg-kf-green hover:bg-kf-greenDark text-white flex items-center justify-center kf-btn-press"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <button
              onClick={() => openSession(openTableModal.id, guestCountInput)}
              className="w-full py-3 rounded-xl bg-kf-green hover:bg-kf-greenDark text-white font-extrabold text-sm transition kf-btn-press"
            >
              Xác nhận mở bàn
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default StaffPosPage;
