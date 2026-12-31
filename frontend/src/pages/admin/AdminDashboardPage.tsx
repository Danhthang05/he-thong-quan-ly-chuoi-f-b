import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LogOut,
  RotateCw,
  LayoutGrid,
  Menu,
  X,
  ExternalLink,
  BarChart3,
  Store,
  QrCode,
  UtensilsCrossed,
  Users,
  Plus,
  Lock,
  Unlock,
  TrendingUp,
  Receipt,
  Flame,
  Pencil,
  Leaf,
  Clock,
  Sparkles,
} from 'lucide-react';
import { apiFetch, formatVnd } from '../../api/client';
import { useAuth } from '../../hooks/useAuth';
import {
  Branch,
  Category,
  DailyRevenuePoint,
  DiningTable,
  MenuItem,
  PageResponse,
  RevenueSummary,
  Role,
  StaffUser,
  TopSellingItem,
} from '../../types/api';
import { FoodIcon } from '../../components/FoodIcon';
import { APP_IMAGES, IMAGE_PRESETS, resolveFoodImage } from '../../utils/foodImages';
import { ROLE_META } from '../../utils/rbac';

type AdminTab = 'reports' | 'branches' | 'tables' | 'menu' | 'users';
type DateRangeKey = 'today' | '7d' | 'month';

const BAR_COLORS = ['#C0321B', '#FF8420', '#0E7647', '#6E2B62', '#1663A8'];

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDateRange(key: DateRangeKey): { from: string; to: string } {
  const now = new Date();
  const to = toIsoDate(now);
  if (key === 'today') return { from: to, to };
  if (key === '7d') {
    const d = new Date(now);
    d.setDate(d.getDate() - 6);
    return { from: toIsoDate(d), to };
  }
  const first = new Date(now.getFullYear(), now.getMonth(), 1);
  return { from: toIsoDate(first), to };
}

function dayLabel(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`);
  const day = d.getDay();
  return day === 0 ? 'CN' : `T${day + 1}`;
}

export const AdminDashboardPage: React.FC = () => {
  const { user, hasPermission, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<AdminTab>('reports');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [branches, setBranches] = useState<Branch[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState<number | null>(
    user?.role === 'SUPER_ADMIN' ? null : user?.branchId ?? null
  );
  const [rangeKey, setRangeKey] = useState<DateRangeKey>('7d');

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
  const [submitting, setSubmitting] = useState(false);

  // Create Staff Modal
  const [createUserOpen, setCreateUserOpen] = useState(false);
  const [newUserFullName, setNewUserFullName] = useState('');
  const [newUserUsername, setNewUserUsername] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserRole, setNewUserRole] = useState<Role>('CASHIER');
  const [newUserBranchId, setNewUserBranchId] = useState<string>('');

  // Create Branch Modal
  const [createBranchOpen, setCreateBranchOpen] = useState(false);
  const [newBranchCode, setNewBranchCode] = useState('');
  const [newBranchName, setNewBranchName] = useState('');
  const [newBranchAddress, setNewBranchAddress] = useState('');
  const [newBranchPhone, setNewBranchPhone] = useState('');

  // Create Table Modal
  const [createTableOpen, setCreateTableOpen] = useState(false);
  const [newTableCode, setNewTableCode] = useState('');
  const [newTableName, setNewTableName] = useState('');
  const [newTableCapacity, setNewTableCapacity] = useState(4);

  // Create / Edit Menu Item Modal
  const [menuModalOpen, setMenuModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [mCategoryId, setMCategoryId] = useState('');
  const [mSku, setMSku] = useState('');
  const [mName, setMName] = useState('');
  const [mDesc, setMDesc] = useState('');
  const [mPrice, setMPrice] = useState('45000');
  const [mImage, setMImage] = useState<string>(APP_IMAGES.phoBo);
  const [mIngredients, setMIngredients] = useState('');
  const [mSpices, setMSpices] = useState('');
  const [mAllergens, setMAllergens] = useState('');
  const [mCalories, setMCalories] = useState('');
  const [mPrepMin, setMPrepMin] = useState('8');
  const [mSpicy, setMSpicy] = useState(0);
  const [mAvailable, setMAvailable] = useState(true);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
  };

  const loadBranches = async () => {
    try {
      const [res, cats] = await Promise.all([
        apiFetch<PageResponse<Branch>>('/api/v1/branches?size=50'),
        apiFetch<Category[]>('/api/v1/categories?activeOnly=true').catch(() => [] as Category[]),
      ]);
      setBranches(res.items);
      setCategories(cats);
      if (user?.role !== 'SUPER_ADMIN' && !selectedBranchId && res.items.length > 0) {
        setSelectedBranchId(res.items[0].id);
      }
      if (!newUserBranchId && res.items.length > 0) {
        setNewUserBranchId(String(user?.branchId ?? res.items[0].id));
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadBranches();
  }, []);

  const loadReports = async () => {
    try {
      const range = getDateRange(rangeKey);
      const sevenRange = getDateRange('7d');
      const branchParam = selectedBranchId ? `&branchId=${selectedBranchId}` : '';

      const [sum, daily, top] = await Promise.all([
        apiFetch<RevenueSummary>(
          `/api/v1/reports/revenue-summary?from=${range.from}&to=${range.to}${branchParam}`
        ),
        apiFetch<DailyRevenuePoint[]>(
          `/api/v1/reports/daily-revenue?from=${sevenRange.from}&to=${sevenRange.to}${branchParam}`
        ).catch(() => [] as DailyRevenuePoint[]),
        apiFetch<TopSellingItem[]>(
          `/api/v1/reports/top-items?from=${range.from}&to=${range.to}${branchParam}`
        ),
      ]);

      setSummary(sum);
      setDailyPoints(daily);
      setTopItems(top);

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

  const handleChangeUserRole = async (target: StaffUser, nextRole: Role) => {
    try {
      const payload = {
        role: nextRole,
        branchId: nextRole === 'SUPER_ADMIN' ? null : target.branchId ?? branches[0]?.id ?? null,
      };
      await apiFetch(`/api/v1/users/${target.id}/role`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      showToast(`Đã đổi vai trò ${target.username} → ${ROLE_META[nextRole].shortLabel}`);
      await loadTabData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể cập nhật vai trò');
    }
  };

  const handleToggleUserStatus = async (target: StaffUser) => {
    try {
      await apiFetch(`/api/v1/users/${target.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ active: !target.active }),
      });
      showToast(
        target.active
          ? `Đã khóa tài khoản ${target.username}`
          : `Đã mở khóa tài khoản ${target.username}`
      );
      await loadTabData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể cập nhật trạng thái');
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiFetch('/api/v1/users', {
        method: 'POST',
        body: JSON.stringify({
          fullName: newUserFullName.trim(),
          username: newUserUsername.trim(),
          email: newUserEmail.trim(),
          password: newUserPassword,
          role: newUserRole,
          branchId: newUserRole === 'SUPER_ADMIN' ? null : Number(newUserBranchId),
        }),
      });
      showToast(`Đã tạo tài khoản ${newUserUsername.trim()}`);
      setCreateUserOpen(false);
      setNewUserFullName('');
      setNewUserUsername('');
      setNewUserEmail('');
      setNewUserPassword('');
      await loadTabData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Tạo nhân viên thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiFetch('/api/v1/branches', {
        method: 'POST',
        body: JSON.stringify({
          code: newBranchCode.trim().toUpperCase(),
          name: newBranchName.trim(),
          address: newBranchAddress.trim(),
          phone: newBranchPhone.trim() || undefined,
        }),
      });
      showToast(`Đã tạo chi nhánh ${newBranchName.trim()}`);
      setCreateBranchOpen(false);
      setNewBranchCode('');
      setNewBranchName('');
      setNewBranchAddress('');
      setNewBranchPhone('');
      await loadBranches();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Tạo chi nhánh thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateTable = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetBranchId = selectedBranchId ?? branches[0]?.id;
    if (!targetBranchId) return;
    setSubmitting(true);
    try {
      await apiFetch(`/api/v1/branches/${targetBranchId}/tables`, {
        method: 'POST',
        body: JSON.stringify({
          tableCode: newTableCode.trim().toUpperCase(),
          tableName: newTableName.trim(),
          capacity: newTableCapacity,
        }),
      });
      showToast(`Đã thêm bàn ${newTableCode.trim().toUpperCase()}`);
      setCreateTableOpen(false);
      setNewTableCode('');
      setNewTableName('');
      setNewTableCapacity(4);
      await loadTabData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Thêm bàn thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const openCreateMenu = () => {
    setEditingItem(null);
    setMCategoryId(String(categories[0]?.id || ''));
    setMSku('');
    setMName('');
    setMDesc('');
    setMPrice('45000');
    setMImage(APP_IMAGES.phoBo);
    setMIngredients('');
    setMSpices('');
    setMAllergens('');
    setMCalories('');
    setMPrepMin('8');
    setMSpicy(0);
    setMAvailable(true);
    setMenuModalOpen(true);
  };

  const openEditMenu = (item: MenuItem) => {
    setEditingItem(item);
    setMCategoryId(String(item.categoryId));
    setMSku(item.sku || '');
    setMName(item.name);
    setMDesc(item.description || '');
    setMPrice(String(item.basePrice));
    setMImage(resolveFoodImage(item.name, item.imageUrl));
    setMIngredients(item.ingredients || '');
    setMSpices(item.spices || '');
    setMAllergens(item.allergens || '');
    setMCalories(item.calories != null ? String(item.calories) : '');
    setMPrepMin(item.prepTimeMinutes != null ? String(item.prepTimeMinutes) : '');
    setMSpicy(item.spicyLevel || 0);
    setMAvailable(item.available);
    setMenuModalOpen(true);
  };

  const handleSaveMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        categoryId: Number(mCategoryId),
        sku: mSku.trim().toUpperCase(),
        name: mName.trim(),
        description: mDesc.trim() || null,
        basePrice: Number(mPrice),
        imageUrl: mImage.trim() || null,
        modifiersConfig: editingItem?.modifiersConfig || [],
        sortOrder: editingItem?.sortOrder ?? 0,
        available: mAvailable,
        ingredients: mIngredients.trim() || null,
        spices: mSpices.trim() || null,
        allergens: mAllergens.trim() || null,
        calories: mCalories ? Number(mCalories) : null,
        prepTimeMinutes: mPrepMin ? Number(mPrepMin) : null,
        spicyLevel: mSpicy,
      };
      if (editingItem) {
        await apiFetch(`/api/v1/menu-items/${editingItem.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast(`Đã cập nhật món ${mName.trim()}`);
      } else {
        await apiFetch('/api/v1/menu-items', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast(`Đã thêm món ${mName.trim()}`);
      }
      setMenuModalOpen(false);
      await loadTabData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lưu món ăn thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const totalItemsSold = useMemo(
    () => topItems.reduce((sum, it) => sum + it.totalQuantity, 0),
    [topItems]
  );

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

  const navItems: {
    id: AdminTab;
    label: string;
    icon: React.FC<{ className?: string }>;
    show: boolean;
  }[] = [
    { id: 'reports', label: 'Báo cáo', icon: BarChart3, show: hasPermission('REPORT_VIEW') },
    { id: 'branches', label: 'Chi nhánh', icon: Store, show: hasPermission('BRANCH_VIEW') },
    { id: 'tables', label: 'Bàn và mã QR', icon: QrCode, show: hasPermission('TABLE_VIEW') },
    { id: 'menu', label: 'Thực đơn & Nguyên liệu', icon: UtensilsCrossed, show: hasPermission('MENU_VIEW') },
    { id: 'users', label: 'Nhân viên', icon: Users, show: hasPermission('USER_VIEW') },
  ];

  const handleNav = (id: AdminTab) => {
    setTab(id);
    setDrawerOpen(false);
  };

  const rangeTitle =
    rangeKey === 'today' ? 'Doanh thu hôm nay' : rangeKey === '7d' ? 'Doanh thu 7 ngày' : 'Doanh thu tháng';
  const roleMeta = user ? ROLE_META[user.role] : null;
  const assignableRoles: Role[] =
    user?.role === 'SUPER_ADMIN'
      ? ['SUPER_ADMIN', 'BRANCH_MANAGER', 'CASHIER', 'KITCHEN_STAFF']
      : ['CASHIER', 'KITCHEN_STAFF'];

  const bannerImg =
    tab === 'menu'
      ? APP_IMAGES.comTam
      : tab === 'tables'
      ? APP_IMAGES.flowQrDining
      : tab === 'branches'
      ? APP_IMAGES.flowKitchenPos
      : APP_IMAGES.heroRestaurant;

  return (
    <div className="min-h-screen bg-kf-cream flex">
      {toast && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 lg:left-auto lg:translate-x-0 lg:right-4 z-[70] bg-kf-plum text-white text-sm font-semibold px-5 py-2.5 rounded-full shadow-lift animate-scale-in">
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

        {user && roleMeta && (
          <div className="mx-3 mb-4 p-3 rounded-2xl bg-kf-plumSoft/90 border border-white/10 space-y-1.5">
            <div className="text-sm font-extrabold text-white truncate">{user.fullName}</div>
            <span className={`inline-block text-[10px] font-extrabold px-2 py-0.5 rounded-full ${roleMeta.badgeClass}`}>
              {roleMeta.shortLabel}
            </span>
            <div className="text-[11px] text-white/75 truncate">
              {user.branchName || 'Phạm vi: Toàn chuỗi'}
            </div>
          </div>
        )}

        <nav className="flex-1 px-3 space-y-1">
          {navItems
            .filter((n) => n.show)
            .map((item) => {
              const active = tab === item.id;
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
        {/* Atmospheric Banner Header */}
        <div className="relative rounded-3xl overflow-hidden shadow-card h-32 sm:h-36 flex items-center justify-between px-5 sm:px-7">
          <img
            src={bannerImg}
            alt="KafeFlow Admin"
            className="absolute inset-0 w-full h-full object-cover animate-ken-burns"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-kf-plum/95 via-kf-plum/80 to-kf-plum/40" />

          <div className="relative z-10 flex items-center gap-3 text-white min-w-0">
            <button
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-white/15 kf-glass text-white shrink-0"
              aria-label="Mở menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold text-kf-amber uppercase tracking-widest">
                Trung tâm quản trị chuỗi F&amp;B
              </p>
              <h1 className="text-xl sm:text-2xl font-extrabold truncate">
                {tab === 'reports' && `Xin chào, ${user?.fullName}`}
                {tab === 'branches' && 'Quản lý chi nhánh'}
                {tab === 'tables' && 'Bàn ăn & Mã QR đặt món'}
                {tab === 'menu' && 'Thực đơn, Nguyên liệu & Gia vị'}
                {tab === 'users' && 'Quản lý nhân viên'}
              </h1>
              <p className="text-xs text-white/80 mt-0.5 truncate">
                {tab === 'reports' &&
                  (selectedBranchId
                    ? `Dữ liệu chi nhánh: ${branches.find((b) => b.id === selectedBranchId)?.name || ''}`
                    : `Tổng hợp toàn chuỗi (${branches.length} chi nhánh)`)}
                {tab === 'menu' && `${menuItems.length} món ăn & thức uống kèm công thức chi tiết`}
                {tab === 'tables' && 'Khách quét mã QR sẽ tự động mở bàn & đặt món ngay'}
                {tab === 'branches' && 'Mở rộng và giám sát các cơ sở trong hệ thống'}
                {tab === 'users' && 'Quản lý tài khoản và chức vụ nhân viên tại chi nhánh'}
              </p>
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-2.5 flex-wrap shrink-0">
            {branches.length > 0 && (tab === 'reports' || tab === 'tables') && (
              <select
                value={selectedBranchId ?? ''}
                onChange={(e) =>
                  setSelectedBranchId(e.target.value ? Number(e.target.value) : null)
                }
                className="font-bold text-xs sm:text-sm text-kf-ink bg-white/95 rounded-xl px-3 py-2 shadow-sm focus:outline-none cursor-pointer"
              >
                {user?.role === 'SUPER_ADMIN' && tab === 'reports' && (
                  <option value="">Tất cả chi nhánh</option>
                )}
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            )}

            {tab === 'branches' && hasPermission('BRANCH_MANAGE') && (
              <button
                onClick={() => setCreateBranchOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-kf-amber hover:bg-kf-amberDark text-kf-ink text-xs sm:text-sm font-extrabold shadow-sm transition kf-btn-press"
              >
                <Plus className="w-4 h-4" /> Thêm chi nhánh
              </button>
            )}

            {tab === 'tables' && hasPermission('TABLE_MANAGE') && (
              <button
                onClick={() => setCreateTableOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-kf-amber hover:bg-kf-amberDark text-kf-ink text-xs sm:text-sm font-extrabold shadow-sm transition kf-btn-press"
              >
                <Plus className="w-4 h-4" /> Thêm bàn
              </button>
            )}

            {tab === 'menu' && hasPermission('MENU_MANAGE') && (
              <button
                onClick={openCreateMenu}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-kf-amber hover:bg-kf-amberDark text-kf-ink text-xs sm:text-sm font-extrabold shadow-sm transition kf-btn-press"
              >
                <Plus className="w-4 h-4" /> Thêm món mới
              </button>
            )}

            {tab === 'users' && hasPermission('USER_MANAGE') && (
              <button
                onClick={() => setCreateUserOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-kf-amber hover:bg-kf-amberDark text-kf-ink text-xs sm:text-sm font-extrabold shadow-sm transition kf-btn-press"
              >
                <Plus className="w-4 h-4" /> Thêm nhân viên
              </button>
            )}
          </div>
        </div>

        {/* Tab: Báo cáo */}
        {tab === 'reports' && (
          <div className="space-y-5 animate-fade-up">
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="bg-kf-crimson text-white rounded-2xl p-4 sm:p-5 shadow-card kf-card-hover relative overflow-hidden">
                <TrendingUp className="w-10 h-10 text-white/15 absolute right-3 bottom-3" />
                <p className="text-xs font-semibold text-white/90">{rangeTitle}</p>
                <p className="text-xl sm:text-2xl font-extrabold mt-1.5 tabular-nums truncate">
                  {formatVnd(summary?.totalRevenue ?? 0)}
                </p>
              </div>

              <div className="bg-kf-orange text-kf-ink rounded-2xl p-4 sm:p-5 shadow-card kf-card-hover relative overflow-hidden">
                <Receipt className="w-10 h-10 text-black/10 absolute right-3 bottom-3" />
                <p className="text-xs font-bold opacity-85">Số đơn thanh toán</p>
                <p className="text-2xl sm:text-3xl font-extrabold mt-1 tabular-nums">
                  {summary?.paidPaymentsCount ?? 0}
                </p>
              </div>

              <div className="bg-kf-green text-white rounded-2xl p-4 sm:p-5 shadow-card kf-card-hover relative overflow-hidden">
                <Flame className="w-10 h-10 text-white/15 absolute right-3 bottom-3" />
                <p className="text-xs font-semibold text-white/90">Số món đã bán</p>
                <p className="text-2xl sm:text-3xl font-extrabold mt-1 tabular-nums">
                  {totalItemsSold}
                </p>
              </div>

              <div className="bg-kf-amber text-kf-ink rounded-2xl p-4 sm:p-5 shadow-card kf-card-hover relative overflow-hidden">
                <LayoutGrid className="w-10 h-10 text-black/10 absolute right-3 bottom-3" />
                <p className="text-xs font-bold opacity-85">Bàn đang có khách</p>
                <p className="text-2xl sm:text-3xl font-extrabold mt-1 tabular-nums">
                  {tableStats.occupied}/{tableStats.total}
                </p>
              </div>
            </section>

            {/* Daily Revenue Bar Chart */}
            <section className="bg-white rounded-3xl p-5 sm:p-6 shadow-card">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-base font-extrabold text-kf-ink">Doanh thu 7 ngày qua</h2>
                <span className="text-xs font-semibold text-kf-muted">Di chuột vào cột để xem chi tiết</span>
              </div>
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
                      className={`w-full rounded-t-xl transition-all duration-500 ${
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

            {/* Top Selling Items */}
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
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition kf-btn-press ${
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
                  Chưa có dữ liệu thanh toán trong khoảng thời gian này.
                </div>
              ) : (
                <div className="space-y-3.5">
                  {topItems.slice(0, 8).map((item, idx) => {
                    const widthPct = Math.max(8, Math.round((item.totalQuantity / maxItemQty) * 100));
                    const color = BAR_COLORS[idx % BAR_COLORS.length];
                    return (
                      <div key={item.menuItemId} className="flex items-center gap-3 sm:gap-4">
                        <FoodIcon name={item.itemName} size="sm" />
                        <div className="w-28 sm:w-40 text-sm font-bold text-kf-ink truncate shrink-0">
                          {item.itemName}
                        </div>
                        <div className="flex-1 h-4 rounded-full bg-kf-cream overflow-hidden hidden sm:block">
                          <div
                            style={{ width: `${widthPct}%`, backgroundColor: color }}
                            className="h-full rounded-full transition-all duration-500"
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

        {/* Tab: Chi nhánh (Card grid with realistic imagery) */}
        {tab === 'branches' && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 animate-fade-up">
            {branches.map((b, idx) => (
              <div
                key={b.id}
                className="bg-white rounded-3xl overflow-hidden shadow-card kf-card-hover flex flex-col"
              >
                <div className="relative h-36 overflow-hidden">
                  <img
                    src={idx % 2 === 0 ? APP_IMAGES.heroRestaurant : APP_IMAGES.flowKitchenPos}
                    alt={b.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                  <span
                    className={`absolute top-3 right-3 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                      b.active ? 'bg-kf-green text-white' : 'bg-kf-crimson text-white'
                    }`}
                  >
                    {b.active ? 'Đang hoạt động' : 'Tạm ngưng'}
                  </span>
                  <div className="absolute bottom-3 left-4 text-white">
                    <div className="text-[11px] font-mono text-kf-amber font-bold">{b.code}</div>
                    <h3 className="text-lg font-extrabold leading-tight">{b.name}</h3>
                  </div>
                </div>
                <div className="p-4 text-sm space-y-1.5 flex-1">
                  <p className="text-kf-muted text-xs leading-relaxed">{b.address || 'Chưa cập nhật địa chỉ'}</p>
                  {b.phone && (
                    <p className="text-xs font-mono font-bold text-kf-plum">☎ {b.phone}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab: Bàn và mã QR */}
        {tab === 'tables' && (
          <div className="bg-white rounded-3xl shadow-card overflow-x-auto animate-fade-up">
            <table className="w-full text-sm min-w-[600px]">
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
                  <tr key={t.id} className="hover:bg-kf-cream/30 transition">
                    <td className="px-5 py-3.5">
                      <div className="font-extrabold text-kf-ink">{t.tableCode || t.tableNumber}</div>
                      {t.tableName && <div className="text-xs text-kf-muted">{t.tableName}</div>}
                    </td>
                    <td className="px-5 py-3.5 text-kf-muted font-semibold">{t.capacity} chỗ</td>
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
                        className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-xl bg-kf-amber/30 text-kf-ink hover:bg-kf-amber/60 transition"
                      >
                        Mở đặt món QR <ExternalLink className="w-3 h-3" />
                      </Link>
                      {hasPermission('TABLE_QR_ROTATE') && (
                        <button
                          onClick={() => rotateQr(t.id)}
                          className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-xl bg-kf-cream hover:bg-kf-creamDeep text-kf-ink transition"
                        >
                          <RotateCw className="w-3 h-3" /> Xoay QR
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab: Thực đơn (Visual Dish Card Grid with Ingredients & Spices) */}
        {tab === 'menu' && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 animate-fade-up">
            {menuItems.map((m) => (
              <div
                key={m.id}
                className="bg-white rounded-3xl overflow-hidden shadow-card kf-card-hover flex flex-col"
              >
                <div className="relative h-40 overflow-hidden bg-kf-cream">
                  <img
                    src={resolveFoodImage(m.name, m.imageUrl)}
                    alt={m.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                    {m.categoryName && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/90 text-kf-ink">
                        {m.categoryName}
                      </span>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                        m.available ? 'bg-kf-green text-white' : 'bg-kf-crimson text-white'
                      }`}
                    >
                      {m.available ? 'Đang bán' : 'Tạm ngưng'}
                    </span>
                  </div>
                  <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between text-white">
                    <span className="px-2.5 py-0.5 rounded-lg bg-kf-crimson text-sm font-extrabold tabular-nums">
                      {formatVnd(m.basePrice)}
                    </span>
                    {m.prepTimeMinutes ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-black/55 px-2 py-0.5 rounded-full">
                        <Clock className="w-3 h-3" /> {m.prepTimeMinutes}p
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-extrabold text-kf-ink text-base truncate">{m.name}</h3>
                      {m.sku && <div className="text-[10px] font-mono text-kf-muted">{m.sku}</div>}
                    </div>
                    {hasPermission('MENU_MANAGE') && (
                      <button
                        onClick={() => openEditMenu(m)}
                        className="p-2 rounded-xl bg-kf-cream hover:bg-kf-amber/50 text-kf-ink transition shrink-0"
                        title="Sửa món & nguyên liệu"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {m.ingredients && (
                    <p className="text-[11px] text-kf-ink/80 line-clamp-2 flex items-start gap-1">
                      <Leaf className="w-3.5 h-3.5 text-kf-green shrink-0 mt-0.5" />
                      <span><span className="font-bold">Nguyên liệu:</span> {m.ingredients}</span>
                    </p>
                  )}
                  {m.spices && (
                    <p className="text-[11px] text-kf-muted line-clamp-2 flex items-start gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-kf-orange shrink-0 mt-0.5" />
                      <span><span className="font-bold">Gia vị:</span> {m.spices}</span>
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab: Nhân viên */}
        {tab === 'users' && (
          <div className="bg-white rounded-3xl shadow-card overflow-x-auto animate-fade-up">
            <table className="w-full text-sm min-w-[700px]">
              <thead className="bg-kf-cream/70 text-kf-muted text-left">
                <tr>
                  <th className="px-5 py-3.5 font-bold">Nhân viên</th>
                  <th className="px-5 py-3.5 font-bold">Chi nhánh</th>
                  <th className="px-5 py-3.5 font-bold">Vai trò</th>
                  <th className="px-5 py-3.5 font-bold">Trạng thái</th>
                  {hasPermission('USER_MANAGE') && (
                    <th className="px-5 py-3.5 font-bold text-right">Thao tác</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-kf-creamDeep">
                {users.map((u) => {
                  const isSelf = u.id === user?.userId;
                  const canEditTarget =
                    hasPermission('USER_MANAGE') &&
                    !isSelf &&
                    (user?.role === 'SUPER_ADMIN' ||
                      (u.role !== 'SUPER_ADMIN' && u.role !== 'BRANCH_MANAGER'));
                  const uRoleMeta = ROLE_META[u.role];
                  return (
                    <tr key={u.id} className="hover:bg-kf-cream/30 transition">
                      <td className="px-5 py-3.5">
                        <div className="font-bold text-kf-ink">
                          {u.fullName}{' '}
                          {isSelf && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-kf-cream text-kf-muted ml-1">
                              Bạn
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-mono text-kf-muted">
                          {u.username} • {u.email}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-kf-muted">{u.branchName || 'Toàn chuỗi'}</td>
                      <td className="px-5 py-3.5">
                        {canEditTarget ? (
                          <select
                            value={u.role}
                            onChange={(e) => handleChangeUserRole(u, e.target.value as Role)}
                            className="text-xs font-bold px-2.5 py-1.5 rounded-xl border border-kf-creamDeep bg-kf-cream/60 text-kf-ink focus:outline-none focus:ring-2 focus:ring-kf-orange cursor-pointer"
                          >
                            {assignableRoles.map((r) => (
                              <option key={r} value={r}>
                                {ROLE_META[r].shortLabel} ({r})
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-bold ${uRoleMeta.badgeClass}`}
                          >
                            {uRoleMeta.shortLabel}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                            u.active
                              ? 'bg-kf-green/15 text-kf-green'
                              : 'bg-kf-blush text-kf-crimson'
                          }`}
                        >
                          {u.active ? 'Hoạt động' : 'Đã khóa'}
                        </span>
                      </td>
                      {hasPermission('USER_MANAGE') && (
                        <td className="px-5 py-3.5 text-right">
                          {canEditTarget ? (
                            <button
                              onClick={() => handleToggleUserStatus(u)}
                              className={`inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-xl transition ${
                                u.active
                                  ? 'bg-kf-blush text-kf-crimson hover:bg-kf-crimson/20'
                                  : 'bg-kf-green/15 text-kf-green hover:bg-kf-green/25'
                              }`}
                            >
                              {u.active ? (
                                <>
                                  <Lock className="w-3.5 h-3.5" /> Khóa
                                </>
                              ) : (
                                <>
                                  <Unlock className="w-3.5 h-3.5" /> Mở khóa
                                </>
                              )}
                            </button>
                          ) : (
                            <span className="text-xs text-kf-muted">—</span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

      </main>

      {/* Modal: Thêm / Sửa món ăn kèm Nguyên liệu & Gia vị */}
      {menuModalOpen && (
        <div
          className="fixed inset-0 bg-kf-plum/60 kf-glass z-50 flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setMenuModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl p-6 shadow-lift space-y-4 animate-scale-in"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-kf-ink">
                {editingItem ? `Chỉnh sửa: ${editingItem.name}` : 'Thêm món ăn mới'}
              </h3>
              <button
                onClick={() => setMenuModalOpen(false)}
                className="p-1.5 rounded-xl bg-kf-cream text-kf-ink"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveMenuItem} className="space-y-3.5">
              <div className="grid sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-kf-ink mb-1">Tên món</label>
                  <input
                    required
                    value={mName}
                    onChange={(e) => setMName(e.target.value)}
                    placeholder="Phở bò tái nạm"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-kf-creamDeep text-sm focus:outline-none focus:ring-2 focus:ring-kf-orange"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-kf-ink mb-1">Mã SKU</label>
                  <input
                    required
                    value={mSku}
                    onChange={(e) => setMSku(e.target.value)}
                    placeholder="PHO-DAC-BIET"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-kf-creamDeep text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-kf-orange"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-kf-ink mb-1">Danh mục</label>
                  <select
                    required
                    value={mCategoryId}
                    onChange={(e) => setMCategoryId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-kf-creamDeep text-sm bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-kf-ink mb-1">Giá gốc (VND)</label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={mPrice}
                    onChange={(e) => setMPrice(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-kf-creamDeep text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-kf-ink mb-1">Trạng thái</label>
                  <select
                    value={mAvailable ? '1' : '0'}
                    onChange={(e) => setMAvailable(e.target.value === '1')}
                    className="w-full px-3 py-2.5 rounded-xl border border-kf-creamDeep text-sm bg-white"
                  >
                    <option value="1">Đang bán</option>
                    <option value="0">Tạm ngưng</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-kf-ink mb-1">Mô tả ngắn</label>
                <input
                  value={mDesc}
                  onChange={(e) => setMDesc(e.target.value)}
                  placeholder="Nước dùng xương bò hầm 12 tiếng..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-kf-creamDeep text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-kf-ink mb-1">Nguyên liệu chính</label>
                <textarea
                  rows={2}
                  value={mIngredients}
                  onChange={(e) => setMIngredients(e.target.value)}
                  placeholder="Bánh phở tươi, thăn bò, nạm bò, hành lá, ngò gai..."
                  className="w-full px-3.5 py-2 rounded-xl border border-kf-creamDeep text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-kf-ink mb-1">Gia vị &amp; Hương vị</label>
                <textarea
                  rows={2}
                  value={mSpices}
                  onChange={(e) => setMSpices(e.target.value)}
                  placeholder="Hoa hồi, quế, thảo quả, gừng nướng, nước mắm..."
                  className="w-full px-3.5 py-2 rounded-xl border border-kf-creamDeep text-sm"
                />
              </div>

              <div className="grid sm:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-kf-ink mb-1">Lưu ý dị ứng</label>
                  <input
                    value={mAllergens}
                    onChange={(e) => setMAllergens(e.target.value)}
                    placeholder="Hải sản, đậu phộng, sữa..."
                    className="w-full px-3.5 py-2 rounded-xl border border-kf-creamDeep text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-kf-ink mb-1">Calo (kcal)</label>
                  <input
                    type="number"
                    min={0}
                    value={mCalories}
                    onChange={(e) => setMCalories(e.target.value)}
                    placeholder="450"
                    className="w-full px-3 py-2 rounded-xl border border-kf-creamDeep text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-kf-ink mb-1">Chế biến (phút)</label>
                  <input
                    type="number"
                    min={0}
                    value={mPrepMin}
                    onChange={(e) => setMPrepMin(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-kf-creamDeep text-sm"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3 items-center">
                <div>
                  <label className="block text-xs font-bold text-kf-ink mb-1">Chọn ảnh món ăn có sẵn</label>
                  <select
                    value={mImage}
                    onChange={(e) => setMImage(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-kf-creamDeep text-sm bg-white"
                  >
                    {IMAGE_PRESETS.map((p) => (
                      <option key={p.url} value={p.url}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-kf-ink mb-1">Độ cay (0–3)</label>
                  <div className="flex gap-1.5">
                    {[0, 1, 2, 3].map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setMSpicy(lvl)}
                        className={`flex-1 py-2 rounded-xl text-xs font-bold border-2 transition ${
                          mSpicy === lvl
                            ? 'border-kf-crimson bg-kf-blush text-kf-crimson'
                            : 'border-kf-creamDeep bg-white text-kf-muted'
                        }`}
                      >
                        {lvl === 0 ? 'Không' : '🌶'.repeat(lvl)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-kf-green hover:bg-kf-greenDark text-white font-extrabold text-sm transition disabled:opacity-60 kf-btn-press"
              >
                {submitting ? 'Đang lưu...' : editingItem ? 'Lưu thay đổi món ăn' : 'Thêm món vào thực đơn'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Thêm bàn mới */}
      {createTableOpen && (
        <div
          className="fixed inset-0 bg-kf-plum/55 kf-glass z-50 flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setCreateTableOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-md rounded-3xl p-6 shadow-lift space-y-4 animate-scale-in"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-kf-ink">Thêm bàn ăn mới</h3>
              <button
                onClick={() => setCreateTableOpen(false)}
                className="p-1.5 rounded-xl bg-kf-cream text-kf-ink"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateTable} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-kf-ink mb-1">Mã bàn</label>
                <input
                  required
                  value={newTableCode}
                  onChange={(e) => setNewTableCode(e.target.value)}
                  placeholder="T07"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-kf-creamDeep text-sm font-mono uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-kf-ink mb-1">Tên bàn</label>
                <input
                  required
                  value={newTableName}
                  onChange={(e) => setNewTableName(e.target.value)}
                  placeholder="Bàn 07 - Sân vườn"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-kf-creamDeep text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-kf-ink mb-1">Sức chứa (người)</label>
                <input
                  required
                  type="number"
                  min={1}
                  max={50}
                  value={newTableCapacity}
                  onChange={(e) => setNewTableCapacity(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-kf-creamDeep text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-kf-green hover:bg-kf-greenDark text-white font-extrabold text-sm transition disabled:opacity-60"
              >
                {submitting ? 'Đang tạo...' : 'Tạo bàn & sinh mã QR'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Tạo nhân viên mới */}
      {createUserOpen && (
        <div
          className="fixed inset-0 bg-kf-plum/55 kf-glass z-50 flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setCreateUserOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-md rounded-3xl p-6 shadow-lift space-y-4 animate-scale-in"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-kf-ink">Thêm nhân viên mới</h3>
              <button
                onClick={() => setCreateUserOpen(false)}
                className="p-1.5 rounded-xl bg-kf-cream text-kf-ink"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateUser} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-kf-ink mb-1">Họ và tên</label>
                <input
                  required
                  value={newUserFullName}
                  onChange={(e) => setNewUserFullName(e.target.value)}
                  placeholder="Nguyễn Minh Anh"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-kf-creamDeep text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-kf-ink mb-1">Username</label>
                  <input
                    required
                    minLength={3}
                    value={newUserUsername}
                    onChange={(e) => setNewUserUsername(e.target.value)}
                    placeholder="minhanh_pos"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-kf-creamDeep text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-kf-ink mb-1">Mật khẩu</label>
                  <input
                    required
                    type="password"
                    minLength={6}
                    value={newUserPassword}
                    onChange={(e) => setNewUserPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-kf-creamDeep text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-kf-ink mb-1">Email</label>
                <input
                  required
                  type="email"
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  placeholder="minhanh@kafeflow.vn"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-kf-creamDeep text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-kf-ink mb-1">Vai trò</label>
                  <select
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value as Role)}
                    className="w-full px-3 py-2.5 rounded-xl border border-kf-creamDeep text-sm bg-white"
                  >
                    {assignableRoles.map((r) => (
                      <option key={r} value={r}>
                        {ROLE_META[r].shortLabel}
                      </option>
                    ))}
                  </select>
                </div>
                {newUserRole !== 'SUPER_ADMIN' && (
                  <div>
                    <label className="block text-xs font-bold text-kf-ink mb-1">Chi nhánh</label>
                    <select
                      value={newUserBranchId}
                      onChange={(e) => setNewUserBranchId(e.target.value)}
                      disabled={user?.role !== 'SUPER_ADMIN'}
                      className="w-full px-3 py-2.5 rounded-xl border border-kf-creamDeep text-sm bg-white disabled:opacity-60"
                    >
                      {branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-kf-green hover:bg-kf-greenDark text-white font-extrabold text-sm transition disabled:opacity-60"
              >
                {submitting ? 'Đang tạo...' : 'Tạo tài khoản nhân viên'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Tạo chi nhánh mới */}
      {createBranchOpen && (
        <div
          className="fixed inset-0 bg-kf-plum/55 kf-glass z-50 flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setCreateBranchOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-md rounded-3xl p-6 shadow-lift space-y-4 animate-scale-in"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-kf-ink">Thêm chi nhánh mới</h3>
              <button
                onClick={() => setCreateBranchOpen(false)}
                className="p-1.5 rounded-xl bg-kf-cream text-kf-ink"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateBranch} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-kf-ink mb-1">Mã chi nhánh</label>
                <input
                  required
                  value={newBranchCode}
                  onChange={(e) => setNewBranchCode(e.target.value)}
                  placeholder="DN-HC-01"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-kf-creamDeep text-sm font-mono uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-kf-ink mb-1">Tên chi nhánh</label>
                <input
                  required
                  value={newBranchName}
                  onChange={(e) => setNewBranchName(e.target.value)}
                  placeholder="KafeFlow Hải Châu"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-kf-creamDeep text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-kf-ink mb-1">Địa chỉ</label>
                <input
                  required
                  value={newBranchAddress}
                  onChange={(e) => setNewBranchAddress(e.target.value)}
                  placeholder="99 Bạch Đằng, Hải Châu, Đà Nẵng"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-kf-creamDeep text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-kf-ink mb-1">Số điện thoại</label>
                <input
                  value={newBranchPhone}
                  onChange={(e) => setNewBranchPhone(e.target.value)}
                  placeholder="0236-3888-3003"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-kf-creamDeep text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-kf-green hover:bg-kf-greenDark text-white font-extrabold text-sm transition disabled:opacity-60"
              >
                {submitting ? 'Đang tạo...' : 'Tạo chi nhánh'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboardPage;
