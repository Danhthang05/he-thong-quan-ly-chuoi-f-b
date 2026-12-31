import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogIn, UserPlus, ArrowLeft, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { apiFetch } from '../api/client';
import { Branch, Role } from '../types/api';
import { APP_IMAGES } from '../utils/foodImages';
import { ROLE_META } from '../utils/rbac';

const DEMO_ACCOUNTS: { role: Role; user: string; pass: string }[] = [
  { role: 'SUPER_ADMIN', user: 'admin', pass: 'admin123' },
  { role: 'BRANCH_MANAGER', user: 'manager_hn', pass: 'staff123' },
  { role: 'CASHIER', user: 'cashier_hn', pass: 'staff123' },
  { role: 'KITCHEN_STAFF', user: 'kitchen_hn', pass: 'staff123' },
];

type Mode = 'login' | 'register';

export const LoginPage: React.FC = () => {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState<Mode>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  // Registration fields
  const [regFullName, setRegFullName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regRole, setRegRole] = useState<'CASHIER' | 'KITCHEN_STAFF'>('CASHIER');
  const [regBranchId, setRegBranchId] = useState<string>('');
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchesLoading, setBranchesLoading] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const from = (location.state as { from?: string } | null)?.from;

  useEffect(() => {
    if (mode === 'register' && branches.length === 0) {
      setBranchesLoading(true);
      apiFetch<Branch[]>('/api/v1/public/branches', { skipAuth: true })
        .then((list) => {
          setBranches(list);
          if (list.length > 0 && !regBranchId) {
            setRegBranchId(String(list[0].id));
          }
        })
        .catch(() => {
          setError('Không thể tải danh sách chi nhánh từ máy chủ. Vui lòng kiểm tra backend.');
        })
        .finally(() => setBranchesLoading(false));
    }
  }, [mode, branches.length, regBranchId]);

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
    setSuccess(null);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);
    try {
      const user = await login(username.trim(), password);
      if (from) {
        navigate(from, { replace: true });
      } else if (user.role === 'SUPER_ADMIN' || user.role === 'BRANCH_MANAGER') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/staff', { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập thất bại');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (regPassword !== regConfirmPassword) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }
    if (!regBranchId) {
      setError('Vui lòng chọn chi nhánh làm việc.');
      return;
    }

    setLoading(true);
    try {
      const user = await register({
        fullName: regFullName.trim(),
        username: regUsername.trim(),
        email: regEmail.trim(),
        password: regPassword,
        branchId: Number(regBranchId),
        role: regRole,
      });
      setSuccess(`Đăng ký thành công tài khoản ${user.username}! Đang chuyển hướng...`);
      setTimeout(() => {
        navigate(from || '/staff', { replace: true });
      }, 400);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng ký tài khoản thất bại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-kf-cream flex items-center justify-center p-4">
      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-lift overflow-hidden grid md:grid-cols-5">
        {/* Left brand panel with realistic cafe ambiance photo */}
        <div className="hidden md:flex md:col-span-2 text-white p-8 flex-col justify-between relative overflow-hidden">
          <img
            src={APP_IMAGES.heroRestaurant}
            alt="KafeFlow không gian quán"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-kf-plum/90 via-kf-plum/80 to-kf-plum/95" />

          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 mb-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-kf-amber to-kf-orange text-kf-plum font-black flex items-center justify-center shadow-sm">
                KF
              </div>
              <span className="text-2xl font-extrabold text-kf-amber tracking-tight">KafeFlow</span>
            </div>
            <p className="text-sm text-white/90 leading-relaxed">
              Hệ thống quản lý chuỗi F&amp;B tích hợp Thu ngân POS, Bếp KDS và Đặt món qua QR thời gian thực.
            </p>
          </div>

          <div className="relative z-10 space-y-2.5">
            <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 space-y-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-kf-amber">
                <ShieldCheck className="w-4 h-4" /> Vận hành đồng bộ thời gian thực
              </div>
              <ul className="space-y-1.5 text-xs text-white/85">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-kf-amber shrink-0" />
                  Đặt món qua QR &amp; đồng bộ ngay xuống bếp
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-kf-amber shrink-0" />
                  Thanh toán tiền mặt &amp; mã VietQR động
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-kf-amber shrink-0" />
                  Quản lý đa chi nhánh &amp; báo cáo doanh thu
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Right auth form */}
        <div className="md:col-span-3 p-6 sm:p-10">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-kf-muted hover:text-kf-ink mb-5"
          >
            <ArrowLeft className="w-4 h-4" /> Quay lại trang chủ
          </Link>

          <div className="mb-5">
            <span className="md:hidden inline-block text-2xl font-extrabold text-kf-crimson mb-1">
              KafeFlow
            </span>
            <h1 className="text-2xl font-extrabold text-kf-ink">
              {mode === 'login' ? 'Đăng nhập hệ thống' : 'Đăng ký tài khoản mới'}
            </h1>
            <p className="text-sm text-kf-muted mt-1">
              {mode === 'login'
                ? 'Dành cho Nhân viên (POS/KDS) và Quản trị viên'
                : 'Tạo tài khoản nhân viên mới (lưu trực tiếp vào PostgreSQL)'}
            </p>
          </div>

          {/* Mode tabs */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-kf-cream/70 rounded-xl mb-5 border border-kf-creamDeep">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`py-2 rounded-lg text-sm font-bold transition ${
                mode === 'login' ? 'bg-white text-kf-ink shadow-sm' : 'text-kf-muted hover:text-kf-ink'
              }`}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`py-2 rounded-lg text-sm font-bold transition ${
                mode === 'register' ? 'bg-white text-kf-ink shadow-sm' : 'text-kf-muted hover:text-kf-ink'
              }`}
            >
              Đăng ký
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-kf-blush border border-kf-crimson/30 text-sm font-medium text-kf-crimson">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm font-medium text-emerald-700">
              {success}
            </div>
          )}

          {mode === 'login' ? (
            <>
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-kf-ink mb-1.5">Tên đăng nhập</label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    placeholder="Ví dụ: admin, cashier_hn..."
                    className="w-full px-4 py-3 rounded-xl border border-kf-creamDeep bg-kf-cream/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-kf-orange text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-kf-ink mb-1.5">Mật khẩu</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="••••••••"
                    className="w-full px-4 py-3 rounded-xl border border-kf-creamDeep bg-kf-cream/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-kf-orange text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-kf-green text-white font-bold hover:bg-kf-greenDark disabled:opacity-60 transition shadow-sm"
                >
                  <LogIn className="w-4 h-4" />
                  {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
                </button>
              </form>

              <p className="text-center text-sm text-kf-muted mt-4">
                Chưa có tài khoản?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className="font-bold text-kf-orange hover:underline"
                >
                  Đăng ký ngay
                </button>
              </p>

              <div className="mt-5 pt-5 border-t border-kf-creamDeep">
                <p className="text-xs font-bold text-kf-muted mb-3">
                  Chọn nhanh tài khoản mẫu (profile dev):
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  {DEMO_ACCOUNTS.map((acc) => {
                    const meta = ROLE_META[acc.role];
                    return (
                      <button
                        key={acc.user}
                        type="button"
                        onClick={() => {
                          setUsername(acc.user);
                          setPassword(acc.pass);
                        }}
                        className="text-left px-3 py-2.5 rounded-xl bg-kf-cream/60 hover:bg-kf-cream border border-kf-creamDeep hover:border-kf-orange/50 transition"
                      >
                        <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full mb-1 ${meta.badgeClass}`}>
                          {meta.shortLabel}
                        </span>
                        <div className="text-xs font-mono font-semibold text-kf-ink">{acc.user}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <label className="block text-sm font-bold text-kf-ink mb-1">Họ và tên</label>
                <input
                  type="text"
                  value={regFullName}
                  onChange={(e) => setRegFullName(e.target.value)}
                  required
                  placeholder="Ví dụ: Nguyễn Văn A"
                  className="w-full px-4 py-2.5 rounded-xl border border-kf-creamDeep bg-kf-cream/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-kf-orange text-sm"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-bold text-kf-ink mb-1">Tên đăng nhập</label>
                  <input
                    type="text"
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    required
                    minLength={3}
                    placeholder="nguyenvana"
                    className="w-full px-4 py-2.5 rounded-xl border border-kf-creamDeep bg-kf-cream/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-kf-orange text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-kf-ink mb-1">Email</label>
                  <input
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    required
                    placeholder="email@kafeflow.vn"
                    className="w-full px-4 py-2.5 rounded-xl border border-kf-creamDeep bg-kf-cream/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-kf-orange text-sm"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-bold text-kf-ink mb-1">Chi nhánh</label>
                  <select
                    value={regBranchId}
                    onChange={(e) => setRegBranchId(e.target.value)}
                    required
                    disabled={branchesLoading}
                    className="w-full px-4 py-2.5 rounded-xl border border-kf-creamDeep bg-kf-cream/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-kf-orange text-sm"
                  >
                    {branchesLoading && <option value="">Đang tải...</option>}
                    {!branchesLoading && branches.length === 0 && (
                      <option value="">Không có chi nhánh</option>
                    )}
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold text-kf-ink mb-1">Vai trò</label>
                  <select
                    value={regRole}
                    onChange={(e) => setRegRole(e.target.value as 'CASHIER' | 'KITCHEN_STAFF')}
                    className="w-full px-4 py-2.5 rounded-xl border border-kf-creamDeep bg-kf-cream/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-kf-orange text-sm"
                  >
                    <option value="CASHIER">Thu ngân (POS)</option>
                    <option value="KITCHEN_STAFF">Bếp / Bar (KDS)</option>
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-bold text-kf-ink mb-1">Mật khẩu</label>
                  <input
                    type="password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    required
                    minLength={6}
                    placeholder="Tối thiểu 6 ký tự"
                    className="w-full px-4 py-2.5 rounded-xl border border-kf-creamDeep bg-kf-cream/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-kf-orange text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-kf-ink mb-1">Xác nhận mật khẩu</label>
                  <input
                    type="password"
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    required
                    minLength={6}
                    placeholder="Nhập lại mật khẩu"
                    className="w-full px-4 py-2.5 rounded-xl border border-kf-creamDeep bg-kf-cream/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-kf-orange text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || branchesLoading}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-kf-orange text-white font-bold hover:opacity-90 disabled:opacity-60 transition shadow-sm"
              >
                <UserPlus className="w-4 h-4" />
                {loading ? 'Đang tạo tài khoản...' : 'Đăng ký & Đăng nhập'}
              </button>

              <p className="text-center text-sm text-kf-muted pt-1">
                Đã có tài khoản?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-bold text-kf-green hover:underline"
                >
                  Đăng nhập
                </button>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
