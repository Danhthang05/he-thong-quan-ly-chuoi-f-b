import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Client } from '@stomp/stompjs';
import {
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  RotateCcw,
  Moon,
  Sun,
  Maximize2,
  Minimize2,
  Ban,
  History,
  Check,
  X,
  RefreshCw,
  AlertTriangle,
  ChefHat,
  Clock,
  Flame,
  Salad,
  Coffee,
  UtensilsCrossed,
  Menu,
} from 'lucide-react';
import { apiFetch, getStoredToken } from '../../api/client';
import { BranchMenuItem, Order, OrderItem, OrderStatus } from '../../types/api';
import { FoodIcon } from '../FoodIcon';
import { APP_IMAGES } from '../../utils/foodImages';

type KitchenZone = 'all' | 'hot' | 'cold' | 'bar';

interface UndoAction {
  orderId: number;
  label: string;
  previousStatus: OrderStatus;
  wasDismissed?: boolean;
  expiresAt: number;
}

interface RealtimeEventPayload {
  type: string;
  branchId: number;
  payload: Order;
}

interface KitchenDisplayProps {
  branchId: number | null;
  onOpenDrawer: () => void;
}

const ZONE_OPTIONS: { id: KitchenZone; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'all', label: 'Tất cả', icon: UtensilsCrossed },
  { id: 'hot', label: 'Bếp nóng', icon: Flame },
  { id: 'cold', label: 'Bếp nguội', icon: Salad },
  { id: 'bar', label: 'Quầy nước', icon: Coffee },
];

function getItemName(item: OrderItem): string {
  return item.itemName ?? item.itemNameSnapshot ?? `Món #${item.menuItemId}`;
}

function getOptionText(item: OrderItem): string {
  return (item.selectedOptions ?? [])
    .map((o) => o.optionLabel ?? o.optionName ?? '')
    .filter(Boolean)
    .join(', ');
}

function getTableLabel(order: Order): string {
  return order.tableName ?? order.tableNumber ?? order.tableCode ?? `Bàn ${order.tableId}`;
}

function classifyZone(name: string, categoryName?: string): Exclude<KitchenZone, 'all'> {
  const hay = `${categoryName ?? ''} ${name}`.toLowerCase();
  if (
    /trà|cà phê|cafe|coffee|nước|sinh tố|đá xay|sữa|soda|latte|matcha|trà sữa|bạc xỉu|juice|drink|beverage|bar|quầy nước|đồ uống|giải khát|bia|mocktail|cocktail/.test(
      hay
    )
  ) {
    return 'bar';
  }
  if (
    /gỏi|salad|khai vị|tráng miệng|bánh|chè|kem|nguội|nem cuốn|gỏi cuốn|chả giò|sữa chua|hoa quả|trái cây|rau|tiramisu|flan/.test(
      hay
    )
  ) {
    return 'cold';
  }
  return 'hot';
}

function isUrgentNote(note?: string): boolean {
  if (!note) return false;
  return /dị ứng|allergy|không ăn được|tuyệt đối|kiêng|hải sản|đậu phộng|lạc|sữa|gluten|cay lắm|không cay/i.test(
    note
  );
}

function formatTimer(createdAt: string | undefined, nowMs: number): {
  text: string;
  minutes: number;
  level: 'ok' | 'warn' | 'late';
} {
  if (!createdAt) return { text: '00:00', minutes: 0, level: 'ok' };
  const elapsedSec = Math.max(0, Math.floor((nowMs - new Date(createdAt).getTime()) / 1000));
  const mm = Math.floor(elapsedSec / 60);
  const ss = elapsedSec % 60;
  const level = mm >= 15 ? 'late' : mm >= 10 ? 'warn' : 'ok';
  return {
    text: `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`,
    minutes: mm,
    level,
  };
}

function playNewOrderChime(ctxRef: React.MutableRefObject<AudioContext | null>) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!ctxRef.current) ctxRef.current = new AudioCtx();
    const ctx = ctxRef.current;
    if (ctx.state === 'suspended') ctx.resume();

    const now = ctx.currentTime;
    const notes = [880, 1174.66]; // A5 -> D6 ("ting-tong")
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.22, now + idx * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.38);
    });
  } catch {
    // Ignore audio errors if blocked by browser autoplay policy
  }
}

export const KitchenDisplay: React.FC<KitchenDisplayProps> = ({ branchId, onOpenDrawer }) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [menuItems, setMenuItems] = useState<BranchMenuItem[]>([]);
  const [dismissedReadyIds, setDismissedReadyIds] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem('kds_dismissed_ready');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [zone, setZone] = useState<KitchenZone>('all');
  const [highlightItemName, setHighlightItemName] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('kds_dark') === '1');
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [wsStatus, setWsStatus] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [loading, setLoading] = useState(false);

  const [undoAction, setUndoAction] = useState<UndoAction | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [soldOutOpen, setSoldOutOpen] = useState(false);
  const [soldOutQuery, setSoldOutQuery] = useState('');
  const [togglingItemId, setTogglingItemId] = useState<number | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const soundEnabledRef = useRef(soundEnabled);
  const undoTimerRef = useRef<number | null>(null);
  const clientRef = useRef<Client | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    localStorage.setItem('kds_dark', darkMode ? '1' : '0');
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem('kds_dismissed_ready', JSON.stringify(dismissedReadyIds.slice(-100)));
  }, [dismissedReadyIds]);

  // Tick every second for live waiting timers
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Track fullscreen changes
  useEffect(() => {
    const handler = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', handler);
    return () => document.removeEventListener('fullscreenchange', handler);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 2800);
  }, []);

  const fetchOrders = useCallback(async () => {
    if (!branchId) return;
    setLoading(true);
    try {
      const data = await apiFetch<Order[]>(
        `/api/v1/branches/${branchId}/kitchen/orders?includeDone=true`
      );
      setOrders(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi tải đơn bếp');
    } finally {
      setLoading(false);
    }
  }, [branchId, showToast]);

  const fetchMenu = useCallback(async () => {
    if (!branchId) return;
    try {
      const data = await apiFetch<BranchMenuItem[]>(`/api/v1/branches/${branchId}/menu`);
      setMenuItems(data);
    } catch {
      // Non-blocking: zone fallback still works by item name
    }
  }, [branchId]);

  useEffect(() => {
    fetchOrders();
    fetchMenu();
  }, [fetchOrders, fetchMenu]);

  // Map menuItemId -> categoryName & imageUrl for zone filtering and real photos
  const menuMetaByItemId = useMemo(() => {
    const m = new Map<number, { categoryName?: string; imageUrl?: string }>();
    menuItems.forEach((mi) => {
      m.set(mi.menuItemId, { categoryName: mi.categoryName, imageUrl: mi.imageUrl });
    });
    return m;
  }, [menuItems]);

  // Connect STOMP WebSocket to /topic/branch/{branchId}/kitchen
  useEffect(() => {
    if (!branchId) return;

    const token = getStoredToken() || '';

    const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const brokerURL = `${protocol}://${window.location.host}/ws`;

    setWsStatus('connecting');
    const client = new Client({
      brokerURL,
      connectHeaders: token ? { Authorization: `Bearer ${token}` } : {},
      reconnectDelay: 3000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      onConnect: () => {
        setWsStatus('connected');
        client.subscribe(`/topic/branch/${branchId}/kitchen`, (frame) => {
          try {
            const event: RealtimeEventPayload = JSON.parse(frame.body);
            if (!event?.payload?.id) return;
            const incoming = event.payload;
            setOrders((prev) => {
              const exists = prev.some((o) => o.id === incoming.id);
              if (exists) {
                return prev.map((o) => (o.id === incoming.id ? incoming : o));
              }
              return [incoming, ...prev];
            });
            if (event.type === 'ORDER_CREATED') {
              setDismissedReadyIds((prev) => prev.filter((id) => id !== incoming.id));
              if (soundEnabledRef.current) {
                playNewOrderChime(audioCtxRef);
              }
            }
          } catch {
            // Ignore malformed frame
          }
        });
      },
      onWebSocketClose: () => setWsStatus('disconnected'),
      onStompError: () => setWsStatus('disconnected'),
      onDisconnect: () => setWsStatus('disconnected'),
    });

    clientRef.current = client;
    client.activate();

    return () => {
      clientRef.current = null;
      client.deactivate();
    };
  }, [branchId]);

  const scheduleUndo = (action: Omit<UndoAction, 'expiresAt'>) => {
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    const expiresAt = Date.now() + 6500;
    setUndoAction({ ...action, expiresAt });
    undoTimerRef.current = window.setTimeout(() => {
      setUndoAction((curr) => (curr && curr.expiresAt <= Date.now() ? null : curr));
    }, 6600);
  };

  const handleUpdateOrderStatus = async (order: Order, nextStatus: OrderStatus) => {
    const previousStatus = order.status;
    // Optimistic update
    setOrders((prev) =>
      prev.map((o) =>
        o.id === order.id
          ? {
              ...o,
              status: nextStatus,
              updatedAt: new Date().toISOString(),
              items: o.items.map((it) =>
                it.itemStatus === 'CANCELLED' && nextStatus !== 'CANCELLED'
                  ? it
                  : { ...it, itemStatus: nextStatus }
              ),
            }
          : o
      )
    );
    try {
      const updated = await apiFetch<Order>(`/api/v1/orders/${order.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      const label =
        nextStatus === 'DONE'
          ? `Đã xong ${getTableLabel(order)}`
          : nextStatus === 'COOKING'
          ? `Bắt đầu nấu ${getTableLabel(order)}`
          : `Đã cập nhật ${getTableLabel(order)}`;
      scheduleUndo({ orderId: order.id, label, previousStatus });
    } catch (err) {
      await fetchOrders();
      showToast(err instanceof Error ? err.message : 'Cập nhật thất bại');
    }
  };

  const handleDismissReady = (order: Order) => {
    setDismissedReadyIds((prev) => [...prev, order.id]);
    scheduleUndo({
      orderId: order.id,
      label: `Đã giao ${getTableLabel(order)}`,
      previousStatus: 'DONE',
      wasDismissed: true,
    });
  };

  const handleUndo = async () => {
    if (!undoAction) return;
    const action = undoAction;
    setUndoAction(null);
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);

    if (action.wasDismissed) {
      setDismissedReadyIds((prev) => prev.filter((id) => id !== action.orderId));
      showToast('Đã hoàn tác đơn vừa giao');
      return;
    }

    try {
      const restored = await apiFetch<Order>(`/api/v1/orders/${action.orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: action.previousStatus }),
      });
      setOrders((prev) => prev.map((o) => (o.id === restored.id ? restored : o)));
      showToast('Đã hoàn tác trạng thái đơn');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể hoàn tác');
    }
  };

  const handleToggleItemStatus = async (order: Order, item: OrderItem) => {
    if (item.itemStatus === 'CANCELLED') return;
    const nextStatus: OrderStatus = item.itemStatus === 'DONE' ? 'COOKING' : 'DONE';
    try {
      const updated = await apiFetch<Order>(`/api/v1/order-items/${item.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      if (updated.status === 'DONE' && order.status !== 'DONE') {
        scheduleUndo({
          orderId: order.id,
          label: `Đủ món - ${getTableLabel(order)} sẵn sàng`,
          previousStatus: order.status,
        });
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi cập nhật món');
    }
  };

  const handleToggleSoldOut = async (item: BranchMenuItem) => {
    if (!branchId) return;
    const currentAvail = item.effectiveAvailable ?? item.available ?? true;
    const nextAvail = !currentAvail;
    setTogglingItemId(item.menuItemId);
    try {
      const updated = await apiFetch<BranchMenuItem>(
        `/api/v1/branches/${branchId}/menu/${item.menuItemId}/availability`,
        {
          method: 'PATCH',
          body: JSON.stringify({ available: nextAvail }),
        }
      );
      setMenuItems((prev) =>
        prev.map((m) => (m.menuItemId === updated.menuItemId ? updated : m))
      );
      showToast(
        nextAvail ? `Đã mở bán lại: ${item.name}` : `Đã báo hết món: ${item.name}`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể cập nhật món');
    } finally {
      setTogglingItemId(null);
    }
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && containerRef.current) {
        await containerRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be denied by browser
    }
  };

  const filterItemsByZone = useCallback(
    (items: OrderItem[]) => {
      if (zone === 'all') return items;
      return items.filter(
        (it) =>
          classifyZone(
            getItemName(it),
            menuMetaByItemId.get(it.menuItemId)?.categoryName
          ) === zone
      );
    },
    [zone, menuMetaByItemId]
  );

  // Orders that still have at least 1 item in selected zone
  const zoneOrders = useMemo(() => {
    return orders
      .filter((o) => o.status !== 'CANCELLED')
      .filter((o) => filterItemsByZone(o.items).length > 0)
      .sort((a, b) => {
        const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return ta - tb; // FIFO: oldest order first
      });
  }, [orders, filterItemsByZone]);

  const kdsNew = useMemo(
    () => zoneOrders.filter((o) => o.status === 'PENDING'),
    [zoneOrders]
  );
  const kdsCooking = useMemo(
    () => zoneOrders.filter((o) => o.status === 'COOKING'),
    [zoneOrders]
  );
  const kdsReady = useMemo(
    () => zoneOrders.filter((o) => o.status === 'DONE' && !dismissedReadyIds.includes(o.id)),
    [zoneOrders, dismissedReadyIds]
  );
  const doneHistory = useMemo(
    () =>
      orders
        .filter((o) => o.status === 'DONE')
        .sort((a, b) => {
          const ta = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
          const tb = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
          return tb - ta;
        }),
    [orders]
  );

  // Shift metrics
  const metrics = useMemo(() => {
    const doneOrders = orders.filter((o) => o.status === 'DONE');
    const durationsMin = doneOrders
      .map((o) => {
        if (!o.createdAt || !o.updatedAt) return null;
        return Math.max(0, (new Date(o.updatedAt).getTime() - new Date(o.createdAt).getTime()) / 60000);
      })
      .filter((v): v is number => v !== null);
    const avgMin =
      durationsMin.length > 0
        ? Math.round(durationsMin.reduce((a, b) => a + b, 0) / durationsMin.length)
        : 0;
    const lateActive = [...kdsNew, ...kdsCooking].filter(
      (o) => formatTimer(o.createdAt, nowMs).level === 'late'
    ).length;
    const lateDone = durationsMin.filter((m) => m >= 15).length;
    return {
      doneCount: doneOrders.length,
      avgMin,
      lateCount: lateActive + lateDone,
    };
  }, [orders, kdsNew, kdsCooking, nowMs]);

  // Aggregate items to cook across PENDING + COOKING orders
  const batchSummary = useMemo(() => {
    const map = new Map<string, { name: string; totalQty: number; pendingQty: number; cookingQty: number }>();
    [...kdsNew, ...kdsCooking].forEach((order) => {
      filterItemsByZone(order.items).forEach((it) => {
        if (it.itemStatus === 'DONE' || it.itemStatus === 'CANCELLED') return;
        const name = getItemName(it);
        const existing = map.get(name) ?? { name, totalQty: 0, pendingQty: 0, cookingQty: 0 };
        existing.totalQty += it.quantity;
        if (order.status === 'PENDING') existing.pendingQty += it.quantity;
        else existing.cookingQty += it.quantity;
        map.set(name, existing);
      });
    });
    return Array.from(map.values()).sort((a, b) => b.totalQty - a.totalQty);
  }, [kdsNew, kdsCooking, filterItemsByZone]);

  const filteredMenuItems = useMemo(() => {
    const q = soldOutQuery.trim().toLowerCase();
    return menuItems.filter((mi) => !q || mi.name.toLowerCase().includes(q));
  }, [menuItems, soldOutQuery]);

  const soldOutCount = useMemo(
    () => menuItems.filter((mi) => !(mi.effectiveAvailable ?? mi.available ?? true)).length,
    [menuItems]
  );

  // Theme classes
  const bgPage = darkMode ? 'bg-slate-950 text-slate-100' : 'bg-kf-cream text-kf-ink';
  const bgSurface = darkMode ? 'bg-slate-900 border border-slate-800 text-slate-100' : 'bg-white text-kf-ink';
  const textMuted = darkMode ? 'text-slate-400' : 'text-kf-muted';
  const chipIdle = darkMode
    ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
    : 'bg-white text-kf-ink hover:bg-kf-creamDeep';

  const renderOrderCard = (order: Order, column: 'new' | 'cooking' | 'ready') => {
    const timer = formatTimer(order.createdAt, nowMs);
    const items = filterItemsByZone(order.items);
    const doneItems = items.filter((i) => i.itemStatus === 'DONE').length;
    const isHighlighted =
      highlightItemName !== null && items.some((i) => getItemName(i) === highlightItemName);

    const timerBadgeClass =
      timer.level === 'late'
        ? 'bg-red-600 text-white animate-pulse'
        : timer.level === 'warn'
        ? 'bg-amber-400 text-slate-950'
        : 'bg-emerald-600 text-white';

    const cardBorder =
      column !== 'ready' && timer.level === 'late'
        ? 'ring-2 ring-red-500'
        : isHighlighted
        ? 'ring-4 ring-kf-amber scale-[1.01]'
        : '';

    return (
      <div
        key={order.id}
        className={`rounded-2xl p-3.5 sm:p-4 space-y-3 shadow-sm transition ${bgSurface} ${cardBorder}`}
      >
        {/* Header: Table + Timer */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <FoodIcon
              name={items[0] ? getItemName(items[0]) : undefined}
              imageUrl={items[0] ? menuMetaByItemId.get(items[0].menuItemId)?.imageUrl : undefined}
              size="sm"
            />
            <div className="min-w-0">
              <div className="font-extrabold text-base leading-tight truncate">
                {getTableLabel(order)}
              </div>
              <div className={`text-xs font-medium ${textMuted}`}>
                #{order.orderNumber ? order.orderNumber.slice(-4) : order.id}
                {items.length > 1 && (
                  <span className="ml-2 font-extrabold text-kf-orange">
                    Tiến độ {doneItems}/{items.length}
                  </span>
                )}
              </div>
            </div>
          </div>

          {column !== 'ready' ? (
            <div
              className={`shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-extrabold tabular-nums ${timerBadgeClass}`}
              title="Thời gian chờ"
            >
              <Clock className="w-3.5 h-3.5" />
              {timer.text}
            </div>
          ) : (
            <span className="shrink-0 text-xs font-extrabold px-2.5 py-1 rounded-xl bg-emerald-100 text-emerald-800">
              Chờ bưng
            </span>
          )}
        </div>

        {/* Order-level note */}
        {order.note && (
          <div className="flex items-start gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-100 text-amber-950 text-xs font-bold border border-amber-300">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-700" />
            <span>Ghi chú đơn: {order.note}</span>
          </div>
        )}

        {/* Item Progress Bar */}
        {column !== 'ready' && items.length > 1 && (
          <div className={`h-1.5 rounded-full overflow-hidden ${darkMode ? 'bg-slate-800' : 'bg-kf-creamDeep'}`}>
            <div
              className="h-full bg-emerald-500 transition-all duration-200"
              style={{ width: `${Math.round((doneItems / items.length) * 100)}%` }}
            />
          </div>
        )}

        {/* Items List (tap to check off each item) */}
        <div className="space-y-2">
          {items.map((it) => {
            const name = getItemName(it);
            const optText = getOptionText(it);
            const checked = it.itemStatus === 'DONE';
            const cancelled = it.itemStatus === 'CANCELLED';
            const urgent = isUrgentNote(it.note);
            const isItemHighlighted = highlightItemName === name;

            return (
              <button
                key={it.id}
                type="button"
                disabled={column === 'ready' || cancelled}
                onClick={() => handleToggleItemStatus(order, it)}
                className={`w-full text-left rounded-xl p-2.5 transition border ${
                  checked && column !== 'ready'
                    ? darkMode
                      ? 'bg-emerald-950/40 border-emerald-800 opacity-70'
                      : 'bg-emerald-50 border-emerald-200 opacity-75'
                    : isItemHighlighted
                    ? darkMode
                      ? 'bg-amber-950/40 border-amber-400'
                      : 'bg-amber-50 border-amber-400'
                    : darkMode
                    ? 'bg-slate-800/60 border-slate-700 hover:border-slate-500'
                    : 'bg-kf-cream/60 border-transparent hover:border-kf-creamDeep'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {column !== 'ready' && (
                    <span
                      className={`mt-0.5 w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border-2 transition ${
                        checked
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : darkMode
                          ? 'border-slate-500 bg-slate-900'
                          : 'border-kf-muted/50 bg-white'
                      }`}
                    >
                      {checked && <Check className="w-4 h-4 stroke-[3]" />}
                    </span>
                  )}

                  <div className="flex-1 min-w-0">
                    <div
                      className={`text-sm sm:text-[15px] font-extrabold leading-snug ${
                        checked && column !== 'ready' ? 'line-through' : ''
                      } ${cancelled ? 'line-through opacity-50' : ''}`}
                    >
                      <span className="text-kf-crimson mr-1">{it.quantity}×</span>
                      {name}
                    </div>

                    {/* Toppings / Modifiers badge */}
                    {optText && (
                      <div
                        className={`mt-1 inline-block px-2 py-0.5 rounded-lg text-xs font-bold ${
                          darkMode
                            ? 'bg-sky-900/60 text-sky-200 border border-sky-700'
                            : 'bg-sky-50 text-sky-900 border border-sky-200'
                        }`}
                      >
                        + {optText}
                      </div>
                    )}

                    {/* Highlighted Item Note */}
                    {it.note && (
                      <div
                        className={`mt-1.5 flex items-start gap-1 px-2 py-1 rounded-lg text-xs font-extrabold border ${
                          urgent
                            ? 'bg-red-100 text-red-900 border-red-400'
                            : 'bg-amber-100 text-amber-950 border-amber-300'
                        }`}
                      >
                        <AlertTriangle
                          className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                            urgent ? 'text-red-700' : 'text-amber-700'
                          }`}
                        />
                        <span>{it.note}</span>
                      </div>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Big Touch-Friendly Action Button */}
        {column === 'new' && (
          <button
            onClick={() => handleUpdateOrderStatus(order, 'COOKING')}
            className="w-full py-3 rounded-xl bg-kf-crimson hover:bg-kf-crimsonDark text-white font-extrabold text-sm transition active:scale-[0.98]"
          >
            Bắt đầu nấu
          </button>
        )}
        {column === 'cooking' && (
          <button
            onClick={() => handleUpdateOrderStatus(order, 'DONE')}
            className="w-full py-3 rounded-xl bg-kf-amber hover:bg-kf-amberDark text-kf-ink font-extrabold text-sm transition active:scale-[0.98]"
          >
            Đã xong
          </button>
        )}
        {column === 'ready' && (
          <div className="flex gap-2">
            <button
              onClick={() => handleUpdateOrderStatus(order, 'COOKING')}
              className={`px-3 py-3 rounded-xl text-xs font-bold transition ${
                darkMode
                  ? 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                  : 'bg-kf-cream hover:bg-kf-creamDeep text-kf-ink'
              }`}
              title="Đưa lại Đang làm"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={() => handleDismissReady(order)}
              className="flex-1 py-3 rounded-xl bg-kf-green hover:bg-kf-greenDark text-white font-extrabold text-sm transition active:scale-[0.98]"
            >
              Đã giao khách
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div ref={containerRef} className={`flex-1 flex flex-col min-h-screen ${bgPage}`}>
      {/* Toast */}
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] bg-kf-plum text-white text-sm font-bold px-5 py-2.5 rounded-full shadow-lift">
          {toast}
        </div>
      )}

      {/* Undo Banner (stays 6.5s at bottom center) */}
      {undoAction && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] flex items-center gap-3 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-lift border border-slate-700">
          <span className="text-sm font-bold">{undoAction.label}</span>
          <button
            onClick={handleUndo}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-kf-amber hover:bg-kf-amberDark text-kf-ink font-extrabold text-sm transition"
          >
            <RotateCcw className="w-4 h-4" /> Hoàn tác
          </button>
        </div>
      )}

      {/* WebSocket Disconnected Critical Warning */}
      {wsStatus === 'disconnected' && (
        <div className="bg-red-600 text-white px-4 py-2 flex items-center justify-center gap-3 text-sm font-extrabold">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>Mất kết nối thời gian thực! Đơn mới có thể không tự hiện.</span>
          <button
            onClick={() => {
              clientRef.current?.activate();
              fetchOrders();
            }}
            className="px-3 py-1 rounded-lg bg-white text-red-700 text-xs font-extrabold hover:bg-red-50 transition"
          >
            Kết nối lại
          </button>
        </div>
      )}

      {/* Top Atmospheric Kitchen Header Banner */}
      {!isFullscreen && (
        <div className="relative h-24 sm:h-28 overflow-hidden shrink-0">
          <img
            src={APP_IMAGES.flowKitchenPos}
            alt="Khu vực Bếp & Bar KafeFlow"
            className="w-full h-full object-cover animate-ken-burns"
          />
          <div className={`absolute inset-0 ${darkMode ? 'bg-slate-950/80' : 'bg-gradient-to-r from-kf-plum/90 via-kf-plum/70 to-kf-crimson/50'}`} />
          <div className="absolute inset-0 px-5 flex items-center justify-between text-white">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-kf-amber">
                Kitchen Display System (KDS)
              </p>
              <h2 className="text-lg sm:text-xl font-extrabold leading-tight">
                Điều phối chế biến thời gian thực
              </h2>
            </div>
            <div className="hidden sm:flex items-center gap-2 text-xs font-bold">
              <span className="px-3 py-1 rounded-full bg-white/15 kf-glass border border-white/20">
                Mới: {kdsNew.length}
              </span>
              <span className="px-3 py-1 rounded-full bg-kf-orange/90 text-white">
                Đang làm: {kdsCooking.length}
              </span>
              <span className="px-3 py-1 rounded-full bg-kf-green/90 text-white">
                Sẵn sàng: {kdsReady.length}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Top Control Bar */}
      <header className="px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2.5 border-b border-black/5">
        <div className="flex items-center gap-2.5">
          <button
            onClick={onOpenDrawer}
            className={`lg:hidden p-2 rounded-xl shadow-card ${chipIdle}`}
            aria-label="Mở menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">Bếp</h1>

          {/* Connection status pill */}
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
              wsStatus === 'connected'
                ? darkMode
                  ? 'bg-emerald-950 text-emerald-300 border border-emerald-700'
                  : 'bg-emerald-100 text-emerald-800'
                : wsStatus === 'connecting'
                ? darkMode
                  ? 'bg-amber-950 text-amber-300 border border-amber-700'
                  : 'bg-amber-100 text-amber-800'
                : 'bg-red-600 text-white'
            }`}
          >
            {wsStatus === 'connected' ? (
              <Wifi className="w-3.5 h-3.5" />
            ) : (
              <WifiOff className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">
              {wsStatus === 'connected'
                ? 'Trực tiếp'
                : wsStatus === 'connecting'
                ? 'Đang nối...'
                : 'Mất kết nối'}
            </span>
          </span>
        </div>

        {/* Zone Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {ZONE_OPTIONS.map((z) => {
            const Icon = z.icon;
            const active = zone === z.id;
            return (
              <button
                key={z.id}
                onClick={() => setZone(z.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition shrink-0 shadow-sm ${
                  active ? 'bg-kf-orange text-white' : chipIdle
                }`}
              >
                <Icon className="w-4 h-4" />
                {z.label}
              </button>
            );
          })}
        </div>

        {/* Right Action Icons */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              if (next) playNewOrderChime(audioCtxRef);
            }}
            className={`p-2 rounded-xl shadow-sm transition ${
              soundEnabled
                ? darkMode
                  ? 'bg-emerald-900/60 text-emerald-300'
                  : 'bg-emerald-50 text-emerald-700'
                : chipIdle
            }`}
            title={soundEnabled ? 'Đang bật âm báo đơn mới' : 'Đang tắt âm báo'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            onClick={() => setSoldOutOpen(true)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold shadow-sm transition ${
              soldOutCount > 0 ? 'bg-red-600 text-white hover:bg-red-700' : chipIdle
            }`}
            title="Báo hết món tạm khóa trên menu QR"
          >
            <Ban className="w-4 h-4" />
            <span className="hidden sm:inline">Hết món</span>
            {soldOutCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-white/25 text-[11px]">
                {soldOutCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setHistoryOpen(true)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold shadow-sm transition ${chipIdle}`}
            title="Lịch sử & chỉ số ca"
          >
            <History className="w-4 h-4" />
            <span className="hidden md:inline">Ca / Lịch sử</span>
          </button>

          <button
            onClick={() => setDarkMode((v) => !v)}
            className={`p-2 rounded-xl shadow-sm transition ${chipIdle}`}
            title={darkMode ? 'Chế độ sáng' : 'Chế độ nền tối'}
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            onClick={toggleFullscreen}
            className={`hidden sm:inline-flex p-2 rounded-xl shadow-sm transition ${chipIdle}`}
            title={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <button
            onClick={() => {
              fetchOrders();
              fetchMenu();
            }}
            className={`p-2 rounded-xl shadow-sm transition ${chipIdle}`}
            title="Làm mới"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </header>

      {/* Main Layout: 3 Columns in Center + Batch Summary Sidebar on Right */}
      <div className="flex-1 flex flex-col xl:flex-row gap-4 p-4 sm:p-5 min-h-0">
        {/* 3 Kanban Columns */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4 items-start min-w-0">
          {/* Column 1: Mới */}
          <section className="bg-kf-crimson rounded-3xl p-3.5 space-y-3 shadow-card">
            <div className="flex items-center justify-between px-1 text-white">
              <h2 className="text-base font-extrabold">Mới</h2>
              <span className="text-xs font-extrabold bg-white/25 px-2.5 py-0.5 rounded-full">
                {kdsNew.length}
              </span>
            </div>
            {kdsNew.length === 0 ? (
              <div className="bg-white/15 text-white/85 rounded-2xl p-6 text-center text-xs font-semibold">
                Không có đơn mới
              </div>
            ) : (
              kdsNew.map((o) => renderOrderCard(o, 'new'))
            )}
          </section>

          {/* Column 2: Đang làm */}
          <section className="bg-kf-orange rounded-3xl p-3.5 space-y-3 shadow-card">
            <div className="flex items-center justify-between px-1 text-white">
              <h2 className="text-base font-extrabold">Đang làm</h2>
              <span className="text-xs font-extrabold bg-white/25 px-2.5 py-0.5 rounded-full">
                {kdsCooking.length}
              </span>
            </div>
            {kdsCooking.length === 0 ? (
              <div className="bg-white/20 text-white/90 rounded-2xl p-6 text-center text-xs font-semibold">
                Chưa có đơn đang nấu
              </div>
            ) : (
              kdsCooking.map((o) => renderOrderCard(o, 'cooking'))
            )}
          </section>

          {/* Column 3: Sẵn sàng */}
          <section className="bg-kf-green rounded-3xl p-3.5 space-y-3 shadow-card">
            <div className="flex items-center justify-between px-1 text-white">
              <h2 className="text-base font-extrabold">Sẵn sàng</h2>
              <span className="text-xs font-extrabold bg-white/25 px-2.5 py-0.5 rounded-full">
                {kdsReady.length}
              </span>
            </div>
            {kdsReady.length === 0 ? (
              <div className="bg-white/15 text-white/85 rounded-2xl p-6 text-center text-xs font-semibold flex flex-col items-center gap-1.5">
                <ChefHat className="w-5 h-5 opacity-75" />
                Chưa có món chờ bưng
              </div>
            ) : (
              kdsReady.map((o) => renderOrderCard(o, 'ready'))
            )}
          </section>
        </div>

        {/* Right Sidebar: Tổng hợp món cần nấu */}
        <aside
          className={`w-full xl:w-72 shrink-0 rounded-3xl p-4 shadow-card flex flex-col gap-3 self-start xl:sticky xl:top-4 ${bgSurface}`}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold">Tổng hợp món cần nấu</h3>
            {highlightItemName && (
              <button
                onClick={() => setHighlightItemName(null)}
                className="text-[11px] font-bold text-kf-orange hover:underline"
              >
                Bỏ lọc
              </button>
            )}
          </div>

          {batchSummary.length === 0 ? (
            <div className={`text-xs py-6 text-center ${textMuted}`}>
              Chưa có món nào cần nấu
            </div>
          ) : (
            <div className="space-y-1.5 max-h-[60vh] overflow-y-auto pr-0.5">
              {batchSummary.map((row) => {
                const active = highlightItemName === row.name;
                return (
                  <button
                    key={row.name}
                    onClick={() => setHighlightItemName(active ? null : row.name)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left transition border ${
                      active
                        ? 'bg-kf-amber text-kf-ink border-kf-amberDark font-extrabold'
                        : darkMode
                        ? 'bg-slate-800/70 border-slate-700 hover:border-slate-500'
                        : 'bg-kf-cream/70 border-transparent hover:border-kf-creamDeep'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold truncate">{row.name}</div>
                      <div className={`text-[11px] ${active ? 'text-kf-ink/75' : textMuted}`}>
                        {row.pendingQty > 0 && `Mới: ${row.pendingQty}`}
                        {row.pendingQty > 0 && row.cookingQty > 0 && ' • '}
                        {row.cookingQty > 0 && `Đang nấu: ${row.cookingQty}`}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 text-base font-extrabold tabular-nums px-2.5 py-0.5 rounded-lg ${
                        active
                          ? 'bg-kf-ink text-kf-amber'
                          : 'bg-kf-crimson text-white'
                      }`}
                    >
                      ×{row.totalQty}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Compact Shift Metrics */}
          <div
            className={`pt-3 mt-1 border-t grid grid-cols-3 gap-2 text-center ${
              darkMode ? 'border-slate-800' : 'border-kf-creamDeep'
            }`}
          >
            <div>
              <div className="text-lg font-extrabold text-emerald-600 tabular-nums">
                {metrics.doneCount}
              </div>
              <div className={`text-[10px] font-bold ${textMuted}`}>Đã xong</div>
            </div>
            <div>
              <div className="text-lg font-extrabold text-kf-orange tabular-nums">
                {metrics.avgMin}p
              </div>
              <div className={`text-[10px] font-bold ${textMuted}`}>TB làm</div>
            </div>
            <div>
              <div className="text-lg font-extrabold text-red-600 tabular-nums">
                {metrics.lateCount}
              </div>
              <div className={`text-[10px] font-bold ${textMuted}`}>Trễ &gt;15p</div>
            </div>
          </div>
        </aside>
      </div>

      {/* Modal: Báo hết món (tạm khóa trên menu QR của khách) */}
      {soldOutOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <div className={`w-full max-w-lg rounded-3xl shadow-lift overflow-hidden flex flex-col max-h-[85vh] ${bgSurface}`}>
            <div className="px-5 py-4 flex items-center justify-between border-b border-black/10">
              <div>
                <h2 className="text-lg font-extrabold">Báo hết món</h2>
                <p className={`text-xs ${textMuted}`}>
                  Tắt món nào sẽ tạm khóa ngay trên menu QR của khách tại chi nhánh này
                </p>
              </div>
              <button
                onClick={() => setSoldOutOpen(false)}
                className={`p-2 rounded-xl ${chipIdle}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="px-5 py-3">
              <input
                value={soldOutQuery}
                onChange={(e) => setSoldOutQuery(e.target.value)}
                placeholder="Tìm tên món..."
                className={`w-full px-3.5 py-2.5 rounded-xl text-sm border outline-none ${
                  darkMode
                    ? 'bg-slate-800 border-slate-700 text-white'
                    : 'bg-kf-cream border-kf-creamDeep text-kf-ink'
                }`}
              />
            </div>
            <div className="px-5 pb-5 overflow-y-auto space-y-2 flex-1">
              {filteredMenuItems.map((mi) => {
                const avail = mi.effectiveAvailable ?? mi.available ?? true;
                return (
                  <div
                    key={mi.menuItemId}
                    className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border ${
                      darkMode ? 'border-slate-700 bg-slate-800/50' : 'border-kf-creamDeep bg-kf-cream/40'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FoodIcon name={mi.name} imageUrl={mi.imageUrl} size="sm" />
                      <div className="min-w-0">
                        <div className="text-sm font-bold truncate">{mi.name}</div>
                        <div className={`text-xs ${textMuted}`}>{mi.categoryName}</div>
                      </div>
                    </div>
                    <button
                      disabled={togglingItemId === mi.menuItemId}
                      onClick={() => handleToggleSoldOut(mi)}
                      className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-extrabold transition ${
                        avail
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          : 'bg-red-600 hover:bg-red-700 text-white'
                      }`}
                    >
                      {togglingItemId === mi.menuItemId
                        ? '...'
                        : avail
                        ? 'Còn hàng'
                        : 'Đã hết'}
                    </button>
                  </div>
                );
              })}
              {filteredMenuItems.length === 0 && (
                <div className={`text-center text-sm py-8 ${textMuted}`}>
                  Không tìm thấy món phù hợp
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Lịch sử đơn đã xong & chỉ số ca */}
      {historyOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <div className={`w-full max-w-2xl rounded-3xl shadow-lift overflow-hidden flex flex-col max-h-[85vh] ${bgSurface}`}>
            <div className="px-5 py-4 flex items-center justify-between border-b border-black/10">
              <h2 className="text-lg font-extrabold">Lịch sử đơn đã xong & Chỉ số ca</h2>
              <button
                onClick={() => setHistoryOpen(false)}
                className={`p-2 rounded-xl ${chipIdle}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3 px-5 py-4">
              <div className={`rounded-2xl p-3 text-center ${darkMode ? 'bg-slate-800' : 'bg-emerald-50'}`}>
                <div className="text-2xl font-extrabold text-emerald-600 tabular-nums">
                  {metrics.doneCount}
                </div>
                <div className={`text-xs font-bold ${textMuted}`}>Đơn đã hoàn thành</div>
              </div>
              <div className={`rounded-2xl p-3 text-center ${darkMode ? 'bg-slate-800' : 'bg-amber-50'}`}>
                <div className="text-2xl font-extrabold text-kf-orange tabular-nums">
                  {metrics.avgMin} phút
                </div>
                <div className={`text-xs font-bold ${textMuted}`}>Thời gian làm TB</div>
              </div>
              <div className={`rounded-2xl p-3 text-center ${darkMode ? 'bg-slate-800' : 'bg-red-50'}`}>
                <div className="text-2xl font-extrabold text-red-600 tabular-nums">
                  {metrics.lateCount}
                </div>
                <div className={`text-xs font-bold ${textMuted}`}>Đơn trễ (&ge;15p)</div>
              </div>
            </div>
            <div className="px-5 pb-5 overflow-y-auto space-y-2.5 flex-1">
              {doneHistory.length === 0 ? (
                <div className={`text-center text-sm py-8 ${textMuted}`}>
                  Chưa có đơn nào hoàn thành trong ca.
                </div>
              ) : (
                doneHistory.map((o) => {
                  const durationMin =
                    o.createdAt && o.updatedAt
                      ? Math.max(
                          0,
                          Math.round(
                            (new Date(o.updatedAt).getTime() - new Date(o.createdAt).getTime()) /
                              60000
                          )
                        )
                      : null;
                  return (
                    <div
                      key={o.id}
                      className={`p-3.5 rounded-2xl border flex items-start justify-between gap-3 ${
                        darkMode ? 'border-slate-700 bg-slate-800/50' : 'border-kf-creamDeep bg-kf-cream/40'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-sm">{getTableLabel(o)}</span>
                          <span className={`text-xs ${textMuted}`}>
                            #{o.orderNumber ? o.orderNumber.slice(-4) : o.id}
                          </span>
                          {durationMin !== null && (
                            <span
                              className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                                durationMin >= 15
                                  ? 'bg-red-100 text-red-700'
                                  : 'bg-emerald-100 text-emerald-700'
                              }`}
                            >
                              {durationMin} phút
                            </span>
                          )}
                        </div>
                        <div className="text-xs mt-1 space-y-0.5">
                          {o.items.map((it) => (
                            <div key={it.id}>
                              {it.quantity}× {getItemName(it)}
                              {it.note ? ` (${it.note})` : ''}
                            </div>
                          ))}
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          handleUpdateOrderStatus(o, 'COOKING');
                          setHistoryOpen(false);
                        }}
                        className="shrink-0 px-3 py-1.5 rounded-xl bg-kf-orange hover:bg-kf-orangeDark text-white text-xs font-extrabold transition"
                      >
                        Làm lại
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default KitchenDisplay;
