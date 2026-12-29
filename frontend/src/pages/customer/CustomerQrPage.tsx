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
} from 'lucide-react';
import { apiFetch, formatVnd } from '../../api/client';
import {
  BranchMenuItem,
  ModifierGroup,
  Payment,
  QrResolveResponse,
  TableSession,
} from '../../types/api';
import { FoodIcon, HeroBowlDecoration } from '../../components/FoodIcon';

interface CartOption {
  groupName: string;
  optionName: string;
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
  COOKING: { label: 'Đang làm', className: 'bg-kf-orange/15 text-kf-orangeDark' },
  DONE: { label: 'Đã xong', className: 'bg-kf-green/15 text-kf-green' },
  CANCELLED: { label: 'Đã hủy', className: 'bg-slate-200 text-slate-600' },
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

  const [modalItem, setModalItem] = useState<BranchMenuItem | null>(null);
  const [modalOptions, setModalOptions] = useState<Record<string, CartOption[]>>({});
  const [modalNote, setModalNote] = useState('');
  const [modalQty, setModalQty] = useState(1);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [paymentModal, setPaymentModal] = useState<Payment | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = async () => {
    if (!qrSecret) return;
    setLoading(true);
    setError(null);
    try {
      const info = await apiFetch<QrResolveResponse>(`/api/v1/public/qr/${qrSecret}`, {
        skipAuth: true,
      });
      setQrInfo(info);
      if (info.hasActiveSession && info.sessionToken) {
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
        setSession(null);
        setMenu([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải thông tin bàn từ mã QR');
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
    if (selectedCategory === 'ALL') return menu;
    return menu.filter((m) => (m.categoryName || 'Khác') === selectedCategory);
  }, [menu, selectedCategory]);

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const cartTotal = cart.reduce((acc, item) => {
    const opts = item.selectedOptions.reduce((s, o) => s + o.priceDelta, 0);
    return acc + (item.menuItem.effectivePrice + opts) * item.quantity;
  }, 0);

  const quickAddOrOpen = (item: BranchMenuItem) => {
    const hasModifiers = (item.modifiersConfig || []).length > 0;
    if (hasModifiers) {
      openModifierModal(item);
      return;
    }
    const key = `${item.menuItemId}--`;
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.key === key);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + 1 };
        return copy;
      }
      return [...prev, { key, menuItem: item, quantity: 1, selectedOptions: [], note: '' }];
    });
    showToast(`Đã thêm ${item.name} vào giỏ`);
  };

  const openModifierModal = (item: BranchMenuItem) => {
    setModalItem(item);
    setModalNote('');
    setModalQty(1);
    const defaults: Record<string, CartOption[]> = {};
    (item.modifiersConfig || []).forEach((g) => {
      if (g.required && !g.multiSelect && g.options?.length > 0) {
        defaults[g.name] = [
          { groupName: g.name, optionName: g.options[0].name, priceDelta: g.options[0].priceDelta },
        ];
      } else {
        defaults[g.name] = [];
      }
    });
    setModalOptions(defaults);
  };

  const toggleOption = (group: ModifierGroup, opt: { name: string; priceDelta: number }) => {
    setModalOptions((prev) => {
      const current = prev[group.name] || [];
      const exists = current.some((o) => o.optionName === opt.name);
      const entry: CartOption = {
        groupName: group.name,
        optionName: opt.name,
        priceDelta: opt.priceDelta,
      };
      if (group.multiSelect) {
        return {
          ...prev,
          [group.name]: exists
            ? current.filter((o) => o.optionName !== opt.name)
            : [...current, entry],
        };
      }
      return { ...prev, [group.name]: [entry] };
    });
  };

  const addToCartFromModal = () => {
    if (!modalItem) return;
    const flatOpts = Object.values(modalOptions).flat();
    const key = `${modalItem.menuItemId}-${flatOpts
      .map((o) => o.optionName)
      .sort()
      .join('|')}-${modalNote}`;
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.key === key);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + modalQty };
        return copy;
      }
      return [
        ...prev,
        { key, menuItem: modalItem, quantity: modalQty, selectedOptions: flatOpts, note: modalNote },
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
              groupName: o.groupName,
              optionName: o.optionName,
            })),
          })),
        }),
      });
      setCart([]);
      setCartOpen(false);
      setActiveTab('orders');
      showToast('Đã gửi đơn xuống bếp thành công!');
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

  const renderCartContents = () => (
    <>
      {cart.length === 0 ? (
        <div className="py-10 text-center text-kf-muted text-sm">
          <ShoppingBag className="w-10 h-10 mx-auto mb-2 opacity-30" />
          Chưa có món nào trong giỏ.
          <br />
          Chạm nút <span className="font-bold text-kf-green">+</span> để thêm món!
        </div>
      ) : (
        <div className="divide-y divide-kf-creamDeep max-h-[50vh] lg:max-h-[420px] overflow-y-auto pr-1">
          {cart.map((c) => {
            const optsPrice = c.selectedOptions.reduce((s, o) => s + o.priceDelta, 0);
            const lineTotal = (c.menuItem.effectivePrice + optsPrice) * c.quantity;
            return (
              <div key={c.key} className="py-3 flex items-center gap-3">
                <FoodIcon name={c.menuItem.name} imageUrl={c.menuItem.imageUrl} size="sm" />
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-sm text-kf-ink truncate">{c.menuItem.name}</div>
                  {c.selectedOptions.length > 0 && (
                    <div className="text-[11px] text-kf-muted truncate">
                      {c.selectedOptions.map((o) => o.optionName).join(', ')}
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
                    className="w-7 h-7 rounded-lg bg-kf-cream hover:bg-kf-creamDeep flex items-center justify-center text-kf-ink"
                  >
                    {c.quantity === 1 ? <Trash2 className="w-3.5 h-3.5 text-kf-crimson" /> : <Minus className="w-3.5 h-3.5" />}
                  </button>
                  <span className="w-5 text-center text-xs font-extrabold tabular-nums">{c.quantity}</span>
                  <button
                    onClick={() => updateCartQty(c.key, 1)}
                    className="w-7 h-7 rounded-lg bg-kf-green hover:bg-kf-greenDark text-white flex items-center justify-center"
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
          className="w-full py-3 rounded-xl bg-kf-amber hover:bg-kf-amberDark text-kf-ink font-extrabold text-sm shadow-sm disabled:opacity-50 transition"
        >
          {placingOrder ? 'Đang gửi đơn...' : `Xác nhận gửi đơn (${cartCount} món)`}
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-kf-cream relative overflow-x-clip pb-28 lg:pb-12">
      {/* Decorative subtle background food art */}
      <HeroBowlDecoration className="fixed -left-16 -bottom-16 w-64 h-52 opacity-20 pointer-events-none select-none rotate-12" />

      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-kf-plum text-white text-sm font-semibold px-5 py-2.5 rounded-full shadow-lift">
          {toast}
        </div>
      )}

      {/* Crimson Hero Banner */}
      <header className="relative bg-kf-crimson text-white overflow-hidden shadow-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-6 sm:pt-7 sm:pb-8 relative z-10 flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-extrabold tracking-wide uppercase text-kf-amber">
                KafeFlow
              </span>
              {qrInfo?.branchName && (
                <span className="text-xs text-white/80">• {qrInfo.branchName}</span>
              )}
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              {qrInfo ? `Bàn ${qrInfo.tableNumber}` : 'Đặt món QR'}
            </h1>
            <p className="text-sm sm:text-base text-white/90 font-medium mt-0.5">
              Hôm nay ăn gì?
            </p>
            {session && (
              <p className="inline-flex items-center gap-1.5 mt-2 px-2.5 py-0.5 rounded-full bg-white/15 text-[11px] font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-kf-amber" />
                Phiên đang mở • Tạm tính {formatVnd(session.totalAmount)}
              </p>
            )}
          </div>

          <button
            onClick={loadData}
            className="p-2.5 rounded-xl bg-white/15 hover:bg-white/25 transition shrink-0"
            title="Tải lại"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {/* Illustrated food bowls on the right */}
        <HeroBowlDecoration className="absolute -right-6 -top-6 sm:right-2 w-48 sm:w-64 h-40 sm:h-48 pointer-events-none select-none opacity-95" />
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 relative z-10">
        {loading ? (
          <div className="bg-white rounded-3xl p-12 text-center text-kf-muted text-sm shadow-card">
            Đang tải thông tin bàn...
          </div>
        ) : error ? (
          <div className="max-w-md mx-auto bg-white rounded-3xl p-8 shadow-card text-center space-y-3">
            <div className="w-16 h-16 rounded-2xl bg-kf-cream flex items-center justify-center mx-auto">
              <QrCode className="w-9 h-9 text-kf-crimson" />
            </div>
            <p className="text-base font-bold text-kf-ink">{error}</p>
            <p className="text-xs text-kf-muted">
              Hãy quét mã QR thật do nhân viên tạo hoặc mở đường dẫn{' '}
              <code className="px-1.5 py-0.5 rounded bg-kf-cream font-mono">/qr/&lt;qrSecret&gt;</code>.
            </p>
            <Link
              to="/"
              className="inline-block mt-2 px-4 py-2 rounded-xl bg-kf-orange text-white text-sm font-bold hover:bg-kf-orangeDark transition"
            >
              Về trang chủ
            </Link>
          </div>
        ) : !session ? (
          <div className="max-w-md mx-auto bg-white rounded-3xl p-8 shadow-card text-center space-y-3">
            <div className="w-16 h-16 rounded-2xl bg-kf-amber/30 flex items-center justify-center mx-auto">
              <QrCode className="w-9 h-9 text-kf-crimson" />
            </div>
            <h2 className="text-xl font-extrabold text-kf-ink">
              Bàn {qrInfo?.tableNumber} chưa mở phiên
            </h2>
            <p className="text-sm text-kf-muted">
              Vui lòng chờ nhân viên mở bàn để bắt đầu gọi món tại bàn.
            </p>
            <button
              onClick={loadData}
              className="px-5 py-2.5 rounded-xl bg-kf-green text-white text-sm font-bold hover:bg-kf-greenDark transition"
            >
              Kiểm tra lại
            </button>
          </div>
        ) : (
          <div className="lg:grid lg:grid-cols-12 lg:gap-6 items-start">
            {/* Left Content: Tabs + Categories + Menu / Orders */}
            <div className="lg:col-span-8 space-y-4">
              {/* Switch Thực đơn / Đơn đã gọi */}
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="inline-flex bg-white p-1 rounded-2xl shadow-card">
                  <button
                    onClick={() => setActiveTab('menu')}
                    className={`px-4 py-2 rounded-xl text-sm font-bold transition ${
                      activeTab === 'menu'
                        ? 'bg-kf-plum text-kf-amber'
                        : 'text-kf-muted hover:text-kf-ink'
                    }`}
                  >
                    Thực đơn
                  </button>
                  <button
                    onClick={() => setActiveTab('orders')}
                    className={`px-4 py-2 rounded-xl text-sm font-bold transition flex items-center gap-1.5 ${
                      activeTab === 'orders'
                        ? 'bg-kf-plum text-kf-amber'
                        : 'text-kf-muted hover:text-kf-ink'
                    }`}
                  >
                    <Receipt className="w-4 h-4" />
                    Đơn đã gọi ({session.orders?.length || 0})
                  </button>
                </div>

                {session.totalAmount > 0 && activeTab === 'orders' && (
                  <button
                    onClick={requestVietQr}
                    className="px-4 py-2 rounded-xl bg-kf-green text-white text-sm font-bold hover:bg-kf-greenDark transition shadow-sm"
                  >
                    Thanh toán VietQR
                  </button>
                )}
              </div>

              {activeTab === 'menu' ? (
                <>
                  {/* Category Pills matching wireframe */}
                  <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
                    {categories.map((cat) => {
                      const active = selectedCategory === cat;
                      return (
                        <button
                          key={cat}
                          onClick={() => setSelectedCategory(cat)}
                          className={`whitespace-nowrap px-4 py-2 rounded-xl text-sm font-bold transition shadow-card ${
                            active
                              ? 'bg-kf-orange text-white'
                              : 'bg-white text-kf-ink hover:bg-kf-creamDeep/70'
                          }`}
                        >
                          {cat === 'ALL' ? 'Tất cả' : cat}
                        </button>
                      );
                    })}
                  </div>

                  {/* Responsive Menu Grid (1 col mobile, 2 cols sm/desktop) */}
                  {filteredMenu.length === 0 ? (
                    <div className="bg-white rounded-3xl p-10 text-center text-kf-muted text-sm shadow-card">
                      Chưa có món trong danh mục này.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {filteredMenu.map((item) => (
                        <div
                          key={item.menuItemId}
                          onClick={() => openModifierModal(item)}
                          className="cursor-pointer bg-white rounded-2xl p-3.5 shadow-card hover:shadow-lift border border-transparent hover:border-kf-orange/40 flex items-center gap-3.5 transition"
                        >
                          <FoodIcon name={item.name} imageUrl={item.imageUrl} size="lg" />
                          <div className="flex-1 min-w-0">
                            <h3 className="font-extrabold text-kf-ink text-base truncate">
                              {item.name}
                            </h3>
                            {item.description && (
                              <p className="text-xs text-kf-muted line-clamp-1">
                                {item.description}
                              </p>
                            )}
                            <div className="font-extrabold text-kf-crimson text-sm mt-1 tabular-nums">
                              {formatVnd(item.effectivePrice)}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              quickAddOrOpen(item);
                            }}
                            aria-label={`Thêm ${item.name}`}
                            className="w-10 h-10 rounded-xl bg-kf-green hover:bg-kf-greenDark text-white flex items-center justify-center shrink-0 transition shadow-sm"
                          >
                            <Plus className="w-5 h-5 stroke-[2.5]" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-4">
                  {!session.orders || session.orders.length === 0 ? (
                    <div className="bg-white rounded-3xl p-10 text-center text-kf-muted text-sm shadow-card">
                      Bạn chưa gửi đơn gọi món nào.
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
                          <div className="flex items-center justify-between">
                            <span className="font-extrabold text-base text-kf-ink">
                              Lượt #{order.roundNo}
                            </span>
                            <span
                              className={`text-xs font-bold px-3 py-1 rounded-full ${meta.className}`}
                            >
                              {meta.label}
                            </span>
                          </div>
                          <div className="divide-y divide-kf-creamDeep">
                            {order.items.map((it) => (
                              <div key={it.id} className="py-2.5 flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0">
                                  <FoodIcon name={it.itemNameSnapshot} size="sm" />
                                  <div className="min-w-0">
                                    <div className="font-bold text-sm text-kf-ink truncate">
                                      {it.quantity} × {it.itemNameSnapshot}
                                    </div>
                                    {it.selectedOptions?.length > 0 && (
                                      <div className="text-xs text-kf-muted truncate">
                                        {it.selectedOptions.map((o) => o.optionName).join(', ')}
                                      </div>
                                    )}
                                  </div>
                                </div>
                                <div className="font-bold text-sm text-kf-ink tabular-nums shrink-0">
                                  {formatVnd(it.lineTotal)}
                                </div>
                              </div>
                            ))}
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

                  {session.totalAmount > 0 && (
                    <button
                      onClick={requestVietQr}
                      className="w-full py-3.5 rounded-2xl bg-kf-green hover:bg-kf-greenDark text-white font-extrabold shadow-sm transition"
                    >
                      Thanh toán VietQR ({formatVnd(session.totalAmount)})
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Desktop Persistent Cart Panel */}
            <aside className="hidden lg:block lg:col-span-4 sticky top-5">
              <div className="bg-white rounded-3xl p-5 shadow-card">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-extrabold text-lg text-kf-crimson">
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

      {/* Mobile Sticky Bottom Yellow Cart Bar matching wireframe */}
      {session && cartCount > 0 && (
        <div className="lg:hidden fixed bottom-4 inset-x-4 max-w-md mx-auto z-30">
          <button
            onClick={() => setCartOpen(true)}
            className="w-full bg-kf-amber hover:bg-kf-amberDark text-kf-ink px-5 py-3.5 rounded-2xl shadow-lift flex items-center justify-center gap-2 font-extrabold text-sm transition"
          >
            Xem giỏ: {cartCount} món, <span className="tabular-nums">{formatVnd(cartTotal)}</span>
          </button>
        </div>
      )}

      {/* Modifier / Topping Modal */}
      {modalItem && (
        <div className="fixed inset-0 bg-kf-plum/50 z-40 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl max-h-[88vh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-lift">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <FoodIcon name={modalItem.name} imageUrl={modalItem.imageUrl} size="md" />
                <div>
                  <h3 className="font-extrabold text-lg text-kf-ink">{modalItem.name}</h3>
                  <p className="text-sm font-bold text-kf-crimson tabular-nums">
                    {formatVnd(modalItem.effectivePrice)}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setModalItem(null)}
                className="p-1.5 rounded-xl bg-kf-cream text-kf-ink hover:bg-kf-creamDeep"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {modalItem.description && (
              <p className="text-sm text-kf-muted">{modalItem.description}</p>
            )}

            {(modalItem.modifiersConfig || []).map((group) => (
              <div key={group.name} className="space-y-2">
                <div className="text-sm font-extrabold text-kf-ink">
                  {group.name} {group.required && <span className="text-kf-crimson">*</span>}
                </div>
                <div className="space-y-2">
                  {group.options.map((opt) => {
                    const selected = (modalOptions[group.name] || []).some(
                      (o) => o.optionName === opt.name
                    );
                    return (
                      <button
                        key={opt.name}
                        type="button"
                        onClick={() => toggleOption(group, opt)}
                        className={`w-full px-3.5 py-2.5 rounded-xl border-2 text-sm flex justify-between items-center font-medium transition ${
                          selected
                            ? 'border-kf-orange bg-kf-cream text-kf-ink font-bold'
                            : 'border-kf-creamDeep bg-white text-kf-ink'
                        }`}
                      >
                        <span>{opt.name}</span>
                        <span className="text-xs font-bold text-kf-crimson tabular-nums">
                          {opt.priceDelta > 0 ? `+${formatVnd(opt.priceDelta)}` : 'Miễn phí'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            <div>
              <label className="block text-sm font-extrabold text-kf-ink mb-1.5">Ghi chú cho bếp</label>
              <input
                value={modalNote}
                onChange={(e) => setModalNote(e.target.value)}
                placeholder="Không hành, ít đường, nhiều đá..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-kf-creamDeep bg-kf-cream/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-kf-orange text-sm"
              />
            </div>

            <div className="flex items-center justify-between pt-2 gap-4">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                  className="w-9 h-9 rounded-xl bg-kf-cream hover:bg-kf-creamDeep flex items-center justify-center"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="font-extrabold text-base w-5 text-center tabular-nums">
                  {modalQty}
                </span>
                <button
                  onClick={() => setModalQty((q) => q + 1)}
                  className="w-9 h-9 rounded-xl bg-kf-green hover:bg-kf-greenDark text-white flex items-center justify-center"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <button
                onClick={addToCartFromModal}
                className="flex-1 py-3 rounded-xl bg-kf-amber hover:bg-kf-amberDark text-kf-ink font-extrabold text-sm shadow-sm transition"
              >
                Thêm vào giỏ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Cart Drawer */}
      {cartOpen && (
        <div className="lg:hidden fixed inset-0 bg-kf-plum/50 z-40 flex items-end justify-center">
          <div className="bg-white w-full max-w-md rounded-t-3xl max-h-[85vh] flex flex-col p-5 shadow-lift">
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
        <div className="fixed inset-0 bg-kf-plum/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full text-center space-y-3 shadow-lift">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-lg text-kf-ink">Thanh toán VietQR</span>
              <button
                onClick={() => setPaymentModal(null)}
                className="p-1.5 rounded-xl bg-kf-cream text-kf-ink"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {paymentModal.vietqrPayload && (
              <img
                src={paymentModal.vietqrPayload}
                alt="VietQR"
                className="w-56 mx-auto rounded-2xl border-2 border-kf-creamDeep"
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
