import React from 'react';
import { Link } from 'react-router-dom';
import { QrCode, UtensilsCrossed, ShieldCheck, ArrowRight } from 'lucide-react';
import { FoodIcon, HeroBowlDecoration } from '../components/FoodIcon';

export const HomePage: React.FC = () => {
  return (
    <div className="min-h-screen bg-kf-cream flex flex-col">
      {/* Top Bar */}
      <header className="bg-kf-plum text-white shadow-sm">
        <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-2xl font-extrabold tracking-tight text-kf-amber">KafeFlow</span>
            <span className="hidden sm:inline-block text-xs text-white/70 border-l border-white/20 pl-3">
              F&amp;B Chain POS &amp; QR Ordering
            </span>
          </div>
          <Link
            to="/login"
            className="text-sm font-bold px-4 py-2 rounded-xl bg-kf-orange text-white hover:bg-kf-orangeDark transition shadow-sm"
          >
            Đăng nhập
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 flex flex-col justify-center gap-8">
        {/* Hero Banner */}
        <section className="relative overflow-hidden rounded-3xl bg-kf-crimson text-white p-6 sm:p-10 shadow-lift">
          <div className="relative z-10 max-w-xl">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-kf-amber text-kf-ink mb-4">
              Kiến trúc 3 luồng độc lập
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight mb-3">
              Hôm nay quán bạn phục vụ gì?
            </h1>
            <p className="text-sm sm:text-base text-white/90 leading-relaxed mb-6">
              Nền tảng quản lý chuỗi F&amp;B tích hợp đặt món tại bàn qua QR, thu ngân POS, màn hình bếp KDS và báo cáo doanh thu thời gian thực.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-kf-amber text-kf-ink font-extrabold text-sm hover:bg-kf-amberDark transition shadow-sm"
              >
                Bắt đầu vận hành <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/qr/demo"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/15 text-white font-bold text-sm hover:bg-white/25 transition"
              >
                <QrCode className="w-4 h-4" /> Thử màn hình khách
              </Link>
            </div>
          </div>

          <HeroBowlDecoration className="hidden md:block absolute -right-6 -top-8 w-80 h-64 opacity-95 pointer-events-none" />
          <div className="flex gap-2 mt-6 md:hidden">
            <FoodIcon name="Phở bò" size="sm" />
            <FoodIcon name="Cơm tấm sườn" size="sm" />
            <FoodIcon name="Gỏi cuốn" size="sm" />
            <FoodIcon name="Bánh mì thịt" size="sm" />
          </div>
        </section>

        {/* 3 Flow Cards */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <Link
            to="/qr/demo"
            className="group bg-white rounded-3xl p-6 shadow-card hover:shadow-lift border-2 border-transparent hover:border-kf-orange transition flex flex-col"
          >
            <div className="w-12 h-12 rounded-2xl bg-kf-cream text-kf-crimson flex items-center justify-center mb-4">
              <QrCode className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-extrabold text-kf-ink mb-2">1. Khách hàng (QR)</h2>
            <p className="text-sm text-kf-muted flex-1 mb-5 leading-relaxed">
              Không cần đăng nhập. Quét mã QR trên bàn để xem menu, chọn topping, gửi đơn xuống bếp và thanh toán VietQR.
            </p>
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-kf-crimson group-hover:translate-x-1 transition">
              Mở trang quét QR <ArrowRight className="w-4 h-4" />
            </span>
          </Link>

          <Link
            to="/staff"
            className="group bg-white rounded-3xl p-6 shadow-card hover:shadow-lift border-2 border-transparent hover:border-kf-green transition flex flex-col"
          >
            <div className="w-12 h-12 rounded-2xl bg-kf-green text-white flex items-center justify-center mb-4">
              <UtensilsCrossed className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-extrabold text-kf-ink mb-2">2. Thu ngân &amp; Bếp</h2>
            <p className="text-sm text-kf-muted flex-1 mb-5 leading-relaxed">
              Sơ đồ bàn trực quan, thanh toán tiền mặt/VietQR và bảng bếp KDS 3 cột (Mới → Đang làm → Sẵn sàng).
            </p>
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-kf-green group-hover:translate-x-1 transition">
              Vào khu Nhân viên <ArrowRight className="w-4 h-4" />
            </span>
          </Link>

          <Link
            to="/admin"
            className="group bg-white rounded-3xl p-6 shadow-card hover:shadow-lift border-2 border-transparent hover:border-kf-plum transition flex flex-col"
          >
            <div className="w-12 h-12 rounded-2xl bg-kf-plum text-kf-amber flex items-center justify-center mb-4">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-extrabold text-kf-ink mb-2">3. Admin (Báo cáo)</h2>
            <p className="text-sm text-kf-muted flex-1 mb-5 leading-relaxed">
              Theo dõi doanh thu 7 ngày, món bán chạy, quản lý chi nhánh, bàn &amp; xoay mã QR, thực đơn và nhân viên.
            </p>
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-kf-plum group-hover:translate-x-1 transition">
              Vào trang Quản trị <ArrowRight className="w-4 h-4" />
            </span>
          </Link>
        </section>
      </main>
    </div>
  );
};

export default HomePage;
