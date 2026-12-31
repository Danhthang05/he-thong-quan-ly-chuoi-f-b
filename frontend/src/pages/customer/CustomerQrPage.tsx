import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ShoppingBag,
  Plus,
  Minus,
  Receipt,
  QrCode,
  X,
  RefreshCw,
  CheckCircle2,
  Trash2,
  Search,
  Sparkles,
  BellRing,
  Clock,
  Flame,
  Leaf,
  AlertTriangle,
  ChefHat,
  Utensils,
} from 'lucide-react';
import { apiFetch, formatVnd } from '../../api/client';
import {
  BranchMenuItem,
  ModifierGroup,
  ModifierOption,
  Payment,
  QrResolveResponse,
  TableSession,
  getPaymentQrUrl,
  getSessionTotal,
  getTableDisplay,
} from '../../types/api';
import { FoodIcon } from '../../components/FoodIcon';
import { APP_IMAGES, resolveFoodImage } from '../../utils/foodImages';

interface CartOption {
  groupCode: string;
  groupName: string;
  optionCode: string;
  optionLabel: string;
  priceDelta: number;
}

interface CartItem {
  key: string;
  menuItem: BranchMenuItem;
  quantity: number;
  selectedOptions: CartOption[];
  note: string;
}

const ORDER_STATUS_META: Record<string, { label: string; className: string }> = {
  PENDING: { label: 'Chờ bếp nhận', className: 'bg-kf-blush text-kf-crimson' },
  COOKING: { label: 'Đang chế biến', className: 'bg-kf-orange/15 text-kf-orangeDark' },
  DONE: { label: 'Sẵn sàng phục vụ', className: 'bg-kf-green/15 text-kf-green' },
  CANCELLED: { label: 'Đã hủy', className: 'bg-slate-200 text-slate-600' },
};

const CALL_REASONS = [
  'Cho thêm nước lọc / đá',
  'Lấy thêm bát đũa / khăn giấy',
  'Tư vấn món ăn / dị ứng',
  'Hỗ trợ thanh toán tại bàn',
];

function getOptionCode(opt: ModifierOption): string {
  return opt.code || opt.label || opt.name || '';
}

function getOptionLabel(opt: ModifierOption): string {
  return opt.label || opt.name || opt.code || '';
}

function getGroupCode(g: ModifierGroup): string {
  return g.code || g.name;
}

function isMultiGroup(g: ModifierGroup): boolean {
  if (typeof g.maxSelect === 'number') return g.maxSelect > 1;
  return Boolean(g.multiSelect);
}

function buildDefaultOptions(item: BranchMenuItem): Record<string, CartOption[]> {
  const defaults: Record<string, CartOption[]> = {};
  (item.modifiersConfig || []).forEach((g) => {
    const gCode = getGroupCode(g);
    const chosen: CartOption[] = [];
    const preselected = (g.options || []).filter((o) => o.defaultSelected);
    if (preselected.length > 0) {
      const limit = g.maxSelect ?? (isMultiGroup(g) ? preselected.length : 1);
      preselected.slice(0, limit).forEach((opt) => {
        chosen.push({
          groupCode: gCode,
          groupName: g.name,
          optionCode: getOptionCode(opt),
          optionLabel: getOptionLabel(opt),
          priceDelta: opt.priceDelta || 0,
        });
      });
    } else if (g.required && !isMultiGroup(g) && g.options?.length > 0) {
      const opt = g.options[0];
      chosen.push({
        groupCode: gCode,
        groupName: g.name,
        optionCode: getOptionCode(opt),
        optionLabel: getOptionLabel(opt),
        priceDelta: opt.priceDelta || 0,
      });
    }
    defaults[gCode] = chosen;
  });
  return defaults;
}

const SpicyBadge: React.FC<{ level?: number }> = ({ level = 0 }) => {
  if (!level || level <= 0) return null;
  const labels = ['', 'Cay nhẹ', 'Cay vừa', 'Rất cay'];
  return (
    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-red-600/90 text-white shadow-sm">
      {Array.from({ length: Math.min(3, level) }).map((_, i) => (
        <Flame key={i} className="w-2.5 h-2.5 fill-amber-300 text-amber-200" />
      ))}
      <span className="ml-0.5">{labels[Math.min(3, level)]}</span>
    </span>
  );
};

export const CustomerQrPage: React.FC = () => {
  const { qrSecret } = useParams<{ qrSecret: string }>();
  const [qrInfo, setQrInfo] = useState<QrResolveResponse | null>(null);
  const [session, setSession] = useState<TableSession | null>(null);
  const [menu, setMenu] = useState<BranchMenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'menu' | 'orders'>('menu');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [modalItem, setModalItem] = useState<BranchMenuItem | null>(null);
  const [modalOptions, setModalOptions] = useState<Record<string, CartOption[]>>({});
  const [modalNote, setModalNote] = useState('');
  const [modalQty, setModalQty] = useState(1);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [paymentModal, setPaymentModal] = useState<Payment | null>(null);
  const [callModalOpen, setCallModalOpen] = useState(false);
  const [callingStaff, setCallingStaff] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
  };

  const loadData = async () => {
    if (!qrSecret) return;
    setLoading(true);
    setError(null);
    try {
      // Backend automatically opens a dining session if the table doesn't have one yet
      const info = await apiFetch<QrResolveResponse>(`/api/v1/public/qr/${qrSecret}`, {
        skipAuth: true,
      });
      setQrInfo(info);

      if (info.sessionToken) {
        const [sess, menuData] = await Promise.all([
          apiFetch<TableSession>(`/api/v1/public/sessions/${info.sessionToken}`, {
            skipAuth: true,
          }),
          apiFetch<BranchMenuItem[]>(`/api/v1/public/sessions/${info.sessionToken}/menu`, {
            skipAuth: true,
          }),
        ]);
        setSession(sess);
        setMenu(menuData);
      } else {
        setError('Không thể khởi tạo phiên gọi món cho bàn này. Vui lòng thử lại.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Mã QR không hợp lệ hoặc đã được xoay vòng');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [qrSecret]);

  const categories = useMemo(() => {
    const names = Array.from(new Set(menu.map((m) => m.categoryName || 'Khác')));
    return ['ALL', ...names];
  }, [menu]);

  const filteredMenu = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menu.filter((m) => {
      const catMatch = selectedCategory === 'ALL' || (m.categoryName || 'Khác') === selectedCategory;
      const textMatch =
        !q ||
        m.name.toLowerCase().includes(q) ||
        (m.description || '').toLowerCase().includes(q) ||
        (m.ingredients || '').toLowerCase().includes(q) ||
        (m.spices || '').toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [menu, selectedCategory, searchQuery]);

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const cartTotal = cart.reduce((acc, item) => {
    const opts = item.selectedOptions.reduce((s, o) => s + o.priceDelta, 0);
    return acc + (item.menuItem.effectivePrice + opts) * item.quantity;
  }, 0);

  const sessionTotal = getSessionTotal(session);
  const tableLabel = getTableDisplay(qrInfo);

  const quickAddOrOpen = (item: BranchMenuItem) => {
    const hasRequiredMissing = (item.modifiersConfig || []).some(
      (g) => g.required && !(g.options || []).some((o) => o.defaultSelected)
    );
    const hasModifiers = (item.modifiersConfig || []).length > 0;
    if (hasModifiers && hasRequiredMissing) {
      openModifierModal(item);
      return;
    }
    const defaultOpts = Object.values(buildDefaultOptions(item)).flat();
    const key = `${item.menuItemId}-${defaultOpts.map((o) => o.optionCode).sort().join('|')}-`;
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.key === key);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + 1 };
        return copy;
      }
      return [...prev, { key, menuItem: item, quantity: 1, selectedOptions: defaultOpts, note: '' }];
    });
    showToast(`Đã thêm ${item.name} vào giỏ`);
  };

  const openModifierModal = (item: BranchMenuItem) => {
    setModalItem(item);
    setModalNote('');
    setModalQty(1);
    setModalOptions(buildDefaultOptions(item));
  };

  const toggleOption = (group: ModifierGroup, opt: ModifierOption) => {
    const gCode = getGroupCode(group);
    const oCode = getOptionCode(opt);
    const oLabel = getOptionLabel(opt);
    const maxSelect = group.maxSelect ?? (isMultiGroup(group) ? 99 : 1);

    setModalOptions((prev) => {
      const current = prev[gCode] || [];
      const exists = current.some((o) => o.optionCode === oCode);
      const entry: CartOption = {
        groupCode: gCode,
        groupName: group.name,
        optionCode: oCode,
        optionLabel: oLabel,
        priceDelta: opt.priceDelta || 0,
      };
      if (isMultiGroup(group)) {
        if (exists) {
          return { ...prev, [gCode]: current.filter((o) => o.optionCode !== oCode) };
        }
        if (current.length >= maxSelect) {
          showToast(`Chỉ chọn tối đa ${maxSelect} mục cho "${group.name}"`);
          return prev;
        }
        return { ...prev, [gCode]: [...current, entry] };
      }
      return { ...prev, [gCode]: [entry] };
    });
  };

  const addToCartFromModal = () => {
    if (!modalItem) return;
    // Check required groups
    for (const g of modalItem.modifiersConfig || []) {
      const gCode = getGroupCode(g);
      const chosen = modalOptions[gCode] || [];
      const minSel = g.required ? Math.max(1, g.minSelect ?? 1) : (g.minSelect ?? 0);
      if (chosen.length < minSel) {
        showToast(`Vui lòng chọn ít nhất ${minSel} mục cho "${g.name}"`);
        return;
      }
    }
    const flatOpts = Object.values(modalOptions).flat();
    const key = `${modalItem.menuItemId}-${flatOpts
      .map((o) => `${o.groupCode}:${o.optionCode}`)
      .sort()
      .join('|')}-${modalNote.trim()}`;
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.key === key);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + modalQty };
        return copy;
      }
      return [
        ...prev,
        {
          key,
          menuItem: modalItem,
          quantity: modalQty,
          selectedOptions: flatOpts,
          note: modalNote.trim(),
        },
      ];
    });
    setModalItem(null);
    showToast(`Đã thêm ${modalItem.name} vào giỏ`);
  };

  const updateCartQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.key === key ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  };

  const placeOrder = async () => {
    if (!session || cart.length === 0) return;
    setPlacingOrder(true);
    try {
      const idempotencyKey = `web-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      await apiFetch(`/api/v1/public/sessions/${session.sessionToken}/orders`, {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({
          idempotencyKey,
          note: '',
          items: cart.map((c) => ({
            menuItemId: c.menuItem.menuItemId,
            quantity: c.quantity,
            note: c.note || undefined,
            selectedOptions: c.selectedOptions.map((o) => ({
              groupCode: o.groupCode,
              optionCode: o.optionCode,
            })),
          })),
        }),
      });
      setCart([]);
      setCartOpen(false);
      setActiveTab('orders');
      showToast('Đã gửi đơn xuống bếp thành công! 👨‍🍳');
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Đặt món thất bại');
    } finally {
      setPlacingOrder(false);
    }
  };

  const requestVietQr = async () => {
    if (!session) return;
    try {
      const payment = await apiFetch<Payment>(
        `/api/v1/public/sessions/${session.sessionToken}/request-payment`,
        {
          method: 'POST',
          skipAuth: true,
        }
      );
      setPaymentModal(payment);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Chưa thể tạo mã VietQR');
    }
  };

  const handleCallStaff = async (reason: string) => {
    if (!session) return;
    setCallingStaff(true);
    try {
      await apiFetch(`/api/v1/public/sessions/${session.sessionToken}/call-staff`, {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({ reason }),
      });
      setCallModalOpen(false);
      showToast('Đã gọi nhân viên! Vui lòng chờ trong giây lát 🔔');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gửi yêu cầu thất bại');
    } finally {
      setCallingStaff(false);
    }
  };

  const renderCartContents = () => (
    <>
      {cart.length === 0 ? (
        <div className="py-10 text-center text-kf-muted text-sm">
          <ShoppingBag className="w-10 h-10 mx-auto mb-2 opacity-30" />
          Chưa có món nào trong giỏ.
          <br />
          Chạm vào món ăn để xem nguyên liệu hoặc bấm <span className="font-bold text-kf-green">+</span> để thêm!
        </div>
      ) : (
        <div className="divide-y divide-kf-creamDeep max-h-[50vh] lg:max-h-[420px] overflow-y-auto pr-1">
          {cart.map((c) => {
            const optsPrice = c.selectedOptions.reduce((s, o) => s + o.priceDelta, 0);
            const lineTotal = (c.menuItem.effectivePrice + optsPrice) * c.quantity;
            return (
              <div key={c.key} className="py-3 flex items-center gap-3 animate-fade-in">
                <FoodIcon name={c.menuItem.name} imageUrl={c.menuItem.imageUrl} size="sm" />
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-sm text-kf-ink truncate">{c.menuItem.name}</div>
                  {c.selectedOptions.length > 0 && (
                    <div className="text-[11px] text-kf-muted truncate">
                      {c.selectedOptions.map((o) => o.optionLabel).join(', ')}
                    </div>
                  )}
                  {c.note && <div className="text-[11px] text-kf-orangeDark italic truncate">{c.note}</div>}
                  <div className="text-xs font-bold text-kf-crimson tabular-nums mt-0.5">
                    {formatVnd(lineTotal)}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => updateCartQty(c.key, -1)}
                    className="w-7 h-7 rounded-lg bg-kf-cream hover:bg-kf-creamDeep flex items-center justify-center text-kf-ink kf-btn-press"
                  >
                    {c.quantity === 1 ? <Trash2 className="w-3.5 h-3.5 text-kf-crimson" /> : <Minus className="w-3.5 h-3.5" />}
                  </button>
                  <span className="w-5 text-center text-xs font-extrabold tabular-nums">{c.quantity}</span>
                  <button
                    onClick={() => updateCartQty(c.key, 1)}
                    className="w-7 h-7 rounded-lg bg-kf-green hover:bg-kf-greenDark text-white flex items-center justify-center kf-btn-press"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="pt-4 mt-2 border-t border-kf-creamDeep space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-bold text-kf-crimson">Tổng cộng</span>
          <span className="text-xl font-extrabold text-kf-crimson tabular-nums">
            {formatVnd(cartTotal)}
          </span>
        </div>
        <button
          onClick={placeOrder}
          disabled={placingOrder || cart.length === 0}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-kf-amber to-kf-orange hover:brightness-105 text-kf-ink font-extrabold text-sm shadow-sm disabled:opacity-50 transition kf-btn-press"
        >
          {placingOrder ? 'Đang gửi đơn xuống bếp...' : `Xác nhận gửi đơn (${cartCount} món)`}
        </button>
      </div>
    </>
  );

  const modalQrUrl = getPaymentQrUrl(paymentModal);

  return (
    <div className="min-h-screen bg-kf-cream relative overflow-x-clip pb-28 lg:pb-12">
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[70] bg-kf-plum text-white text-sm font-semibold px-5 py-2.5 rounded-full shadow-lift animate-scale-in">
          {toast}
        </div>
      )}

      {/* Atmospheric Photography Hero Banner with Ken Burns effect */}
      <header className="relative text-white overflow-hidden shadow-lg">
        <img
          src={APP_IMAGES.flowQrDining}
          alt="KafeFlow Dining"
          className="absolute inset-0 w-full h-full object-cover animate-ken-burns"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-kf-plum/95 via-kf-crimson/80 to-kf-plum/55" />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-8 sm:pt-9 sm:pb-10 relative z-10 flex items-start justify-between gap-4">
          <div className="space-y-2 animate-fade-up">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wide bg-kf-amber text-kf-ink shadow-sm">
                KafeFlow QR
              </span>
              {qrInfo?.branchName && (
                <span className="text-xs font-semibold text-white/90">• {qrInfo.branchName}</span>
              )}
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              {qrInfo ? tableLabel : 'Đặt món tại bàn'}
            </h1>
            <p className="text-sm text-white/90 font-medium flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-kf-amber" />
              Chọn món ngay — xem đầy đủ nguyên liệu, gia vị &amp; gửi thẳng xuống bếp
            </p>
            {session && (
              <div className="flex items-center gap-2 flex-wrap pt-1">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 kf-glass border border-white/25 text-xs font-bold">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  Đang phục vụ • Tạm tính {formatVnd(sessionTotal)}
                </span>
                <button
                  onClick={() => setCallModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-kf-amber text-kf-ink text-xs font-extrabold hover:bg-kf-amberDark transition kf-btn-press shadow-sm"
                >
                  <BellRing className="w-3.5 h-3.5" /> Gọi nhân viên
                </button>
              </div>
            )}
          </div>

          <button
            onClick={loadData}
            className="p-2.5 rounded-xl bg-white/15 hover:bg-white/25 kf-glass border border-white/25 transition shrink-0 kf-btn-press"
            title="Tải lại"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 relative z-10">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-fade-in">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="bg-white rounded-3xl overflow-hidden shadow-card">
                <div className="h-40 bg-kf-creamDeep animate-pulse" />
                <div className="p-4 space-y-2.5">
                  <div className="h-4 w-2/3 bg-kf-creamDeep rounded-lg animate-pulse" />
                  <div className="h-3 w-full bg-kf-cream rounded-lg animate-pulse" />
                  <div className="h-3 w-4/5 bg-kf-cream rounded-lg animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="max-w-md mx-auto bg-white rounded-3xl p-8 shadow-card text-center space-y-3 animate-scale-in">
            <div className="w-16 h-16 rounded-2xl bg-kf-cream flex items-center justify-center mx-auto">
              <QrCode className="w-9 h-9 text-kf-crimson" />
            </div>
            <p className="text-base font-bold text-kf-ink">{error}</p>
            <p className="text-xs text-kf-muted">
              Hãy quét mã QR thật do nhân viên tạo hoặc mở đường dẫn{' '}
              <code className="px-1.5 py-0.5 rounded bg-kf-cream font-mono">/qr/&lt;qrSecret&gt;</code>.
            </p>
            <div className="flex justify-center gap-2 pt-1">
              <button
                onClick={loadData}
                className="px-4 py-2 rounded-xl bg-kf-green text-white text-sm font-bold hover:bg-kf-greenDark transition"
              >
                Thử lại
              </button>
              <Link
                to="/"
                className="px-4 py-2 rounded-xl bg-kf-orange text-white text-sm font-bold hover:bg-kf-orangeDark transition"
              >
                Về trang chủ
              </Link>
            </div>
          </div>
        ) : session && (
          <div className="lg:grid lg:grid-cols-12 lg:gap-6 items-start">
            {/* Left Content */}
            <div className="lg:col-span-8 space-y-4">
              {/* Switch Thực đơn / Đơn đã gọi + Search */}
              <div className="flex items-center justify-between gap-3 flex-wrap animate-fade-up">
                <div className="inline-flex bg-white p-1 rounded-2xl shadow-card">
                  <button
                    onClick={() => setActiveTab('menu')}
                    className={`px-4 py-2 rounded-xl text-sm font-bold transition kf-btn-press ${
                      activeTab === 'menu'
                        ? 'bg-kf-plum text-kf-amber shadow-sm'
                        : 'text-kf-muted hover:text-kf-ink'
                    }`}
                  >
                    Thực đơn ({menu.length})
                  </button>
                  <button
                    onClick={() => setActiveTab('orders')}
                    className={`px-4 py-2 rounded-xl text-sm font-bold transition flex items-center gap-1.5 kf-btn-press ${
                      activeTab === 'orders'
                        ? 'bg-kf-plum text-kf-amber shadow-sm'
                        : 'text-kf-muted hover:text-kf-ink'
                    }`}
                  >
                    <Receipt className="w-4 h-4" />
                    Đơn đã gọi ({session.orders?.length || 0})
                  </button>
                </div>

                {activeTab === 'menu' && (
                  <div className="relative flex-1 sm:max-w-xs min-w-[200px]">
                    <Search className="w-4 h-4 text-kf-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Tìm món, nguyên liệu, gia vị..."
                      className="w-full pl-9 pr-3.5 py-2 rounded-2xl bg-white shadow-card text-sm focus:outline-none focus:ring-2 focus:ring-kf-orange transition"
                    />
                  </div>
                )}

                {sessionTotal > 0 && activeTab === 'orders' && (
                  <button
                    onClick={requestVietQr}
                    className="px-4 py-2 rounded-xl bg-kf-green text-white text-sm font-bold hover:bg-kf-greenDark transition shadow-sm kf-btn-press"
                  >
                    Thanh toán VietQR
                  </button>
                )}
              </div>

              {activeTab === 'menu' ? (
                <>
                  {/* Category Pills */}
                  <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                    {categories.map((cat) => {
                      const active = selectedCategory === cat;
                      return (
                        <button
                          key={cat}
                          onClick={() => setSelectedCategory(cat)}
                          className={`whitespace-nowrap px-4 py-2 rounded-xl text-sm font-bold transition shadow-card kf-btn-press ${
                            active
                              ? 'bg-kf-orange text-white shadow-sm'
                              : 'bg-white text-kf-ink hover:bg-kf-creamDeep/70'
                          }`}
                        >
                          {cat === 'ALL' ? 'Tất cả' : cat}
                        </button>
                      );
                    })}
                  </div>

                  {/* Visual Food Photo Card Grid with Ingredients & Spice badges */}
                  {filteredMenu.length === 0 ? (
                    <div className="bg-white rounded-3xl p-10 text-center text-kf-muted text-sm shadow-card">
                      Không tìm thấy món phù hợp.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {filteredMenu.map((item, idx) => {
                        const imgSrc = resolveFoodImage(item.name, item.imageUrl);
                        return (
                          <div
                            key={item.menuItemId}
                            onClick={() => openModifierModal(item)}
                            style={{ animationDelay: `${Math.min(idx * 40, 320)}ms` }}
                            className="group cursor-pointer bg-white rounded-3xl overflow-hidden shadow-card kf-card-hover border-2 border-transparent hover:border-kf-orange/50 flex flex-col animate-fade-up"
                          >
                            <div className="relative h-44 overflow-hidden bg-kf-cream">
                              <img
                                src={imgSrc}
                                alt={item.name}
                                loading="lazy"
                                className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
                              <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 flex-wrap">
                                {item.categoryName && (
                                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/90 text-kf-ink kf-glass">
                                    {item.categoryName}
                                  </span>
                                )}
                                <SpicyBadge level={item.spicyLevel} />
                              </div>
                              <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-end justify-between gap-2">
                                <span className="px-3 py-1 rounded-xl text-sm font-extrabold bg-kf-crimson text-white shadow-sm tabular-nums">
                                  {formatVnd(item.effectivePrice)}
                                </span>
                                <div className="flex items-center gap-1.5">
                                  {item.prepTimeMinutes ? (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-black/55 text-white kf-glass">
                                      <Clock className="w-3 h-3" /> {item.prepTimeMinutes}p
                                    </span>
                                  ) : null}
                                  {item.calories ? (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-black/55 text-white kf-glass">
                                      {item.calories} kcal
                                    </span>
                                  ) : null}
                                </div>
                              </div>
                            </div>

                            <div className="p-4 flex flex-col gap-2 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <h3 className="font-extrabold text-kf-ink text-base leading-snug truncate">
                                    {item.name}
                                  </h3>
                                  {item.description && (
                                    <p className="text-xs text-kf-muted line-clamp-2 mt-0.5 leading-relaxed">
                                      {item.description}
                                    </p>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    quickAddOrOpen(item);
                                  }}
                                  aria-label={`Thêm ${item.name}`}
                                  className="w-10 h-10 rounded-xl bg-kf-green hover:bg-kf-greenDark text-white flex items-center justify-center shrink-0 transition shadow-sm kf-btn-press"
                                >
                                  <Plus className="w-5 h-5 stroke-[2.5]" />
                                </button>
                              </div>

                              {(item.ingredients || item.spices) && (
                                <div className="mt-auto pt-2 border-t border-kf-creamDeep/80 space-y-1 text-[11px]">
                                  {item.ingredients && (
                                    <p className="text-kf-ink/80 line-clamp-1 flex items-center gap-1">
                                      <Leaf className="w-3 h-3 text-kf-green shrink-0" />
                                      <span><span className="font-bold">Nguyên liệu:</span> {item.ingredients}</span>
                                    </p>
                                  )}
                                  {item.spices && (
                                    <p className="text-kf-muted line-clamp-1 flex items-center gap-1">
                                      <Sparkles className="w-3 h-3 text-kf-orange shrink-0" />
                                      <span><span className="font-bold">Gia vị:</span> {item.spices}</span>
                                    </p>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-4 animate-fade-up">
                  {!session.orders || session.orders.length === 0 ? (
                    <div className="bg-white rounded-3xl p-10 text-center text-kf-muted text-sm shadow-card space-y-3">
                      <ChefHat className="w-12 h-12 mx-auto opacity-30" />
                      <p>Bạn chưa gửi đơn gọi món nào.</p>
                      <button
                        onClick={() => setActiveTab('menu')}
                        className="px-4 py-2 rounded-xl bg-kf-orange text-white text-sm font-bold hover:bg-kf-orangeDark transition"
                      >
                        Xem thực đơn ngay
                      </button>
                    </div>
                  ) : (
                    session.orders.map((order) => {
                      const meta = ORDER_STATUS_META[order.status] || {
                        label: order.status,
                        className: 'bg-kf-cream text-kf-ink',
                      };
                      return (
                        <div
                          key={order.id}
                          className="bg-white rounded-2xl p-5 shadow-card space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-extrabold text-base text-kf-ink">
                              Đơn #{order.orderNumber || order.roundNo || order.id}
                            </span>
                            <span
                              className={`text-xs font-bold px-3 py-1 rounded-full ${meta.className}`}
                            >
                              {meta.label}
                            </span>
                          </div>
                          <div className="divide-y divide-kf-creamDeep">
                            {order.items.map((it) => {
                              const name = it.itemName || it.itemNameSnapshot || `Món #${it.menuItemId}`;
                              return (
                                <div key={it.id} className="py-2.5 flex items-center justify-between gap-3">
                                  <div className="flex items-center gap-3 min-w-0">
                                    <FoodIcon name={name} size="sm" />
                                    <div className="min-w-0">
                                      <div className="font-bold text-sm text-kf-ink truncate">
                                        {it.quantity} × {name}
                                      </div>
                                      {it.selectedOptions?.length > 0 && (
                                        <div className="text-xs text-kf-muted truncate">
                                          {it.selectedOptions.map((o) => o.optionLabel || o.optionName).join(', ')}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                  <div className="font-bold text-sm text-kf-ink tabular-nums shrink-0">
                                    {formatVnd(it.lineTotal)}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                          <div className="pt-2 border-t border-kf-creamDeep flex justify-between font-extrabold text-sm">
                            <span className="text-kf-muted">Tổng lượt</span>
                            <span className="text-kf-crimson tabular-nums">
                              {formatVnd(order.totalAmount)}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}

                  {sessionTotal > 0 && (
                    <button
                      onClick={requestVietQr}
                      className="w-full py-3.5 rounded-2xl bg-kf-green hover:bg-kf-greenDark text-white font-extrabold shadow-sm transition kf-btn-press"
                    >
                      Thanh toán VietQR ({formatVnd(sessionTotal)})
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Desktop Persistent Cart Panel */}
            <aside className="hidden lg:block lg:col-span-4 sticky top-5 animate-fade-up stagger-2">
              <div className="bg-white rounded-3xl p-5 shadow-card border border-kf-creamDeep/70">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-extrabold text-lg text-kf-crimson flex items-center gap-2">
                    <ShoppingBag className="w-5 h-5" />
                    Giỏ hàng ({cartCount})
                  </h2>
                  {cart.length > 0 && (
                    <button
                      onClick={() => setCart([])}
                      className="text-xs font-bold text-kf-muted hover:text-kf-crimson"
                    >
                      Xóa hết
                    </button>
                  )}
                </div>
                {renderCartContents()}
              </div>
            </aside>
          </div>
        )}
      </main>

      {/* Mobile Sticky Bottom Yellow Cart Bar */}
      {session && cartCount > 0 && (
        <div className="lg:hidden fixed bottom-4 inset-x-4 max-w-md mx-auto z-30 animate-slide-up">
          <button
            onClick={() => setCartOpen(true)}
            className="w-full bg-gradient-to-r from-kf-amber to-kf-orange text-kf-ink px-5 py-3.5 rounded-2xl shadow-lift flex items-center justify-center gap-2 font-extrabold text-sm transition kf-btn-press animate-pulse-ring"
          >
            <ShoppingBag className="w-4 h-4" />
            Xem giỏ: {cartCount} món • <span className="tabular-nums">{formatVnd(cartTotal)}</span>
          </button>
        </div>
      )}

      {/* Dish Detail, Ingredients, Spices & Topping Modal */}
      {modalItem && (
        <div
          className="fixed inset-0 bg-kf-plum/60 kf-glass z-40 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
          onClick={() => setModalItem(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto shadow-lift animate-scale-in"
          >
            <div className="relative h-56 bg-kf-cream">
              <img
                src={resolveFoodImage(modalItem.name, modalItem.imageUrl)}
                alt={modalItem.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
              <button
                onClick={() => setModalItem(null)}
                className="absolute top-3 right-3 p-2 rounded-xl bg-black/45 text-white hover:bg-black/65 kf-glass"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="absolute top-3 left-3 flex items-center gap-1.5 flex-wrap">
                <SpicyBadge level={modalItem.spicyLevel} />
                {modalItem.prepTimeMinutes ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-black/50 text-white kf-glass">
                    <Clock className="w-3 h-3" /> {modalItem.prepTimeMinutes} phút
                  </span>
                ) : null}
                {modalItem.calories ? (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-black/50 text-white kf-glass">
                    {modalItem.calories} kcal
                  </span>
                ) : null}
              </div>
              <div className="absolute bottom-3 left-4 right-4 text-white">
                <h3 className="font-extrabold text-2xl leading-tight">{modalItem.name}</h3>
                <p className="text-base font-extrabold text-kf-amber tabular-nums mt-0.5">
                  {formatVnd(modalItem.effectivePrice)}
                </p>
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              {modalItem.description && (
                <p className="text-sm text-kf-muted leading-relaxed">{modalItem.description}</p>
              )}

              {/* Ingredients & Spices Details Box */}
              {(modalItem.ingredients || modalItem.spices || modalItem.allergens) && (
                <div className="rounded-2xl bg-kf-cream/65 border border-kf-creamDeep p-4 space-y-3">
                  {modalItem.ingredients && (
                    <div className="flex items-start gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-kf-green/15 text-kf-green flex items-center justify-center shrink-0 mt-0.5">
                        <Leaf className="w-4 h-4" />
                      </div>
                      <div className="text-xs leading-relaxed">
                        <div className="font-extrabold text-kf-ink uppercase tracking-wide text-[10px]">
                          Nguyên liệu chính
                        </div>
                        <p className="text-kf-ink/90 mt-0.5">{modalItem.ingredients}</p>
                      </div>
                    </div>
                  )}

                  {modalItem.spices && (
                    <div className="flex items-start gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-kf-orange/15 text-kf-orangeDark flex items-center justify-center shrink-0 mt-0.5">
                        <Utensils className="w-4 h-4" />
                      </div>
                      <div className="text-xs leading-relaxed">
                        <div className="font-extrabold text-kf-ink uppercase tracking-wide text-[10px]">
                          Gia vị &amp; Hương vị đặc trưng
                        </div>
                        <p className="text-kf-ink/90 mt-0.5">{modalItem.spices}</p>
                      </div>
                    </div>
                  )}

                  {modalItem.allergens && modalItem.allergens !== 'Không có' && (
                    <div className="flex items-start gap-2.5 pt-2 border-t border-kf-creamDeep">
                      <AlertTriangle className="w-4 h-4 text-kf-crimson shrink-0 mt-0.5" />
                      <div className="text-xs text-kf-crimson">
                        <span className="font-extrabold">Lưu ý dị ứng:</span> {modalItem.allergens}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Modifier Groups */}
              {(modalItem.modifiersConfig || []).map((group) => {
                const gCode = getGroupCode(group);
                const maxSel = group.maxSelect ?? (isMultiGroup(group) ? group.options.length : 1);
                return (
                  <div key={gCode} className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-extrabold text-kf-ink">
                        {group.name} {group.required && <span className="text-kf-crimson">*</span>}
                      </span>
                      <span className="text-[11px] font-semibold text-kf-muted">
                        {isMultiGroup(group) ? `Chọn tối đa ${maxSel}` : 'Chọn 1'}
                      </span>
                    </div>
                    <div className="space-y-2">
                      {group.options.map((opt) => {
                        const oCode = getOptionCode(opt);
                        const oLabel = getOptionLabel(opt);
                        const selected = (modalOptions[gCode] || []).some(
                          (o) => o.optionCode === oCode
                        );
                        return (
                          <button
                            key={oCode}
                            type="button"
                            onClick={() => toggleOption(group, opt)}
                            className={`w-full px-3.5 py-2.5 rounded-xl border-2 text-sm flex justify-between items-center font-medium transition kf-btn-press ${
                              selected
                                ? 'border-kf-orange bg-kf-cream text-kf-ink font-bold shadow-sm'
                                : 'border-kf-creamDeep bg-white text-kf-ink hover:border-kf-orange/40'
                            }`}
                          >
                            <span>{oLabel}</span>
                            <span className="text-xs font-bold text-kf-crimson tabular-nums">
                              {opt.priceDelta > 0 ? `+${formatVnd(opt.priceDelta)}` : 'Miễn phí'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              <div>
                <label className="block text-sm font-extrabold text-kf-ink mb-1.5">Ghi chú cho bếp</label>
                <input
                  value={modalNote}
                  onChange={(e) => setModalNote(e.target.value)}
                  placeholder="Không hành, ít đường, dị ứng đậu phộng..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-kf-creamDeep bg-kf-cream/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-kf-orange text-sm"
                />
              </div>

              <div className="flex items-center justify-between pt-2 gap-4">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                    className="w-9 h-9 rounded-xl bg-kf-cream hover:bg-kf-creamDeep flex items-center justify-center kf-btn-press"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="font-extrabold text-base w-5 text-center tabular-nums">
                    {modalQty}
                  </span>
                  <button
                    onClick={() => setModalQty((q) => q + 1)}
                    className="w-9 h-9 rounded-xl bg-kf-green hover:bg-kf-greenDark text-white flex items-center justify-center kf-btn-press"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <button
                  onClick={addToCartFromModal}
                  className="flex-1 py-3 rounded-xl bg-gradient-to-r from-kf-amber to-kf-orange hover:brightness-105 text-kf-ink font-extrabold text-sm shadow-sm transition kf-btn-press"
                >
                  Thêm vào giỏ hàng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Call Staff Modal */}
      {callModalOpen && (
        <div
          className="fixed inset-0 bg-kf-plum/55 kf-glass z-50 flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setCallModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-lift animate-scale-in"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-kf-amber/30 text-kf-crimson flex items-center justify-center">
                  <BellRing className="w-5 h-5" />
                </div>
                <h3 className="font-extrabold text-lg text-kf-ink">Gọi nhân viên hỗ trợ</h3>
              </div>
              <button
                onClick={() => setCallModalOpen(false)}
                className="p-1.5 rounded-xl bg-kf-cream text-kf-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-kf-muted">
              Chọn nhu cầu của bạn, nhân viên {tableLabel} sẽ nhận thông báo ngay trên màn hình POS.
            </p>
            <div className="space-y-2">
              {CALL_REASONS.map((reason) => (
                <button
                  key={reason}
                  disabled={callingStaff}
                  onClick={() => handleCallStaff(reason)}
                  className="w-full text-left px-4 py-3 rounded-2xl border-2 border-kf-creamDeep hover:border-kf-orange hover:bg-kf-cream/60 text-sm font-bold text-kf-ink transition kf-btn-press disabled:opacity-60"
                >
                  {reason}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Cart Drawer */}
      {cartOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-kf-plum/55 kf-glass z-40 flex items-end justify-center animate-fade-in"
          onClick={() => setCartOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-md rounded-t-3xl max-h-[85vh] flex flex-col p-5 shadow-lift animate-slide-up"
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-extrabold text-lg text-kf-crimson">Giỏ hàng của bạn</h3>
              <button
                onClick={() => setCartOpen(false)}
                className="p-1.5 rounded-xl bg-kf-cream text-kf-ink"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderCartContents()}
          </div>
        </div>
      )}

      {/* VietQR Payment Modal */}
      {paymentModal && (
        <div
          className="fixed inset-0 bg-kf-plum/60 kf-glass z-50 flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setPaymentModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl p-6 max-w-sm w-full text-center space-y-3 shadow-lift animate-scale-in"
          >
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-lg text-kf-ink">Thanh toán VietQR</span>
              <button
                onClick={() => setPaymentModal(null)}
                className="p-1.5 rounded-xl bg-kf-cream text-kf-ink"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {modalQrUrl && (
              <img
                src={modalQrUrl}
                alt="VietQR"
                className="w-56 mx-auto rounded-2xl border-2 border-kf-creamDeep shadow-sm"
              />
            )}
            <div className="text-2xl font-extrabold text-kf-green tabular-nums">
              {formatVnd(paymentModal.expectedAmount)}
            </div>
            <div className="text-xs text-kf-muted">
              Nội dung CK:{' '}
              <span className="font-mono font-bold text-kf-ink">
                {paymentModal.paymentReference}
              </span>
            </div>
            <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-kf-green">
              <CheckCircle2 className="w-4 h-4" /> Quét bằng app ngân hàng để thanh toán
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomerQrPage;
