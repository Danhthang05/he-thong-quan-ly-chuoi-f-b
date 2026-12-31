import React from 'react';
import { Link } from 'react-router-dom';
import {
  QrCode,
  UtensilsCrossed,
  ShieldCheck,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { APP_IMAGES } from '../utils/foodImages';

export const HomePage: React.FC = () => {
  return (
    <div className="min-h-screen bg-kf-cream flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-kf-plum/95 backdrop-blur-md text-white border-b border-white/10">
        <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-kf-amber to-kf-orange text-kf-plum font-black flex items-center justify-center shadow-sm">
              KF
            </div>
            <div>
              <span className="text-xl font-extrabold tracking-tight text-kf-amber block leading-none">
                KafeFlow
              </span>
              <span className="text-[11px] text-white/70 hidden sm:block">
                F&amp;B Chain POS &amp; QR Ordering
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/qr/demo"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl bg-white/10 text-white hover:bg-white/20 transition"
            >
              <QrCode className="w-3.5 h-3.5 text-kf-amber" /> Demo Menu QR
            </Link>
            <Link
              to="/login"
              className="text-sm font-bold px-4 py-2 rounded-xl bg-kf-orange text-white hover:bg-kf-orangeDark transition shadow-sm"
            >
              Đăng nhập
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-10">
        {/* Hero Banner with Realistic Photography */}
        <section className="relative overflow-hidden rounded-3xl shadow-lift min-h-[360px] sm:min-h-[400px] flex items-center">
          <img
            src={APP_IMAGES.heroRestaurant}
            alt="Không gian nhà hàng và món ăn KafeFlow"
            className="absolute inset-0 w-full h-full object-cover animate-ken-burns"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-kf-plum/95 via-kf-plum/80 to-kf-plum/30" />

          <div className="relative z-10 max-w-xl p-6 sm:p-11 text-white space-y-5 animate-fade-up">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-kf-amber/95 text-kf-ink shadow-sm">
              <Sparkles className="w-3.5 h-3.5" />
              Nền tảng quản lý chuỗi nhà hàng hiện đại
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.12]">
              Vận hành chuỗi F&amp;B{' '}
              <span className="text-kf-amber">mượt mà</span> từng bàn ăn
            </h1>

            <p className="text-sm sm:text-base text-white/90 leading-relaxed">
              Khách hàng quét mã QR đặt món ngay tại bàn, đồng bộ thời gian thực xuống Thu ngân POS &amp; Bếp KDS, tích hợp thanh toán VietQR và báo cáo doanh thu tức thời.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-kf-amber text-kf-ink font-extrabold text-sm hover:bg-kf-amberDark transition shadow-md"
              >
                Bắt đầu vận hành <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/qr/demo"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/15 backdrop-blur-sm border border-white/25 text-white font-bold text-sm hover:bg-white/25 transition"
              >
                <QrCode className="w-4 h-4 text-kf-amber" /> Trải nghiệm menu QR
              </Link>
            </div>
          </div>
        </section>

        {/* 3 Flow Cards with Real Photography Headers */}
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-4 flex-wrap">
            <div>
              <h2 className="text-2xl font-extrabold text-kf-ink">3 Luồng vận hành chuyên biệt</h2>
              <p className="text-sm text-kf-muted mt-0.5">
                Tách biệt giao diện và dữ liệu theo đúng vai trò sử dụng thực tế tại quán
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Flow 1: Customer QR */}
            <Link
              to="/qr/demo"
              className="group bg-white rounded-3xl overflow-hidden shadow-card kf-card-hover border-2 border-transparent hover:border-kf-orange transition flex flex-col"
            >
              <div className="relative h-44 overflow-hidden">
                <img
                  src={APP_IMAGES.flowQrDining}
                  alt="Đặt món tại bàn qua QR"
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-kf-amber text-kf-ink shadow-sm">
                  Public • Không cần đăng nhập
                </span>
                <div className="absolute bottom-3 left-3 flex items-center gap-2 text-white">
                  <div className="w-8 h-8 rounded-xl bg-kf-crimson flex items-center justify-center">
                    <QrCode className="w-4 h-4" />
                  </div>
                  <span className="font-extrabold text-base">1. Khách hàng (QR)</span>
                </div>
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <p className="text-sm text-kf-muted flex-1 leading-relaxed mb-4">
                  Quét mã QR trên bàn để xem thực đơn hình ảnh trực quan, chọn size/topping, gửi đơn idempotent và quét VietQR thanh toán.
                </p>
                <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-kf-crimson group-hover:translate-x-1 transition">
                  Mở trang đặt món QR <ArrowRight className="w-4 h-4" />
                </span>
              </div>
            </Link>

            {/* Flow 2: Staff POS & KDS */}
            <Link
              to="/staff"
              className="group bg-white rounded-3xl overflow-hidden shadow-card hover:shadow-lift border-2 border-transparent hover:border-kf-green transition flex flex-col"
            >
              <div className="relative h-44 overflow-hidden">
                <img
                  src={APP_IMAGES.flowKitchenPos}
                  alt="Thu ngân POS và Bếp KDS"
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-kf-green text-white shadow-sm">
                  Thu ngân • Bếp / Bar
                </span>
                <div className="absolute bottom-3 left-3 flex items-center gap-2 text-white">
                  <div className="w-8 h-8 rounded-xl bg-kf-green flex items-center justify-center">
                    <UtensilsCrossed className="w-4 h-4" />
                  </div>
                  <span className="font-extrabold text-base">2. Thu ngân &amp; Bếp KDS</span>
                </div>
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <p className="text-sm text-kf-muted flex-1 leading-relaxed mb-4">
                  Sơ đồ bàn trực quan, mở/hủy phiên, thu tiền mặt hoặc VietQR, cùng màn hình KDS thời gian thực lọc theo khu bếp nóng/nguội/bar.
                </p>
                <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-kf-green group-hover:translate-x-1 transition">
                  Vào khu Nhân viên <ArrowRight className="w-4 h-4" />
                </span>
              </div>
            </Link>

            {/* Flow 3: Admin & RBAC */}
            <Link
              to="/admin"
              className="group bg-white rounded-3xl overflow-hidden shadow-card hover:shadow-lift border-2 border-transparent hover:border-kf-plum transition flex flex-col"
            >
              <div className="relative h-44 overflow-hidden">
                <img
                  src={APP_IMAGES.comTam}
                  alt="Quản trị chuỗi và báo cáo doanh thu"
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-kf-plum/85 via-kf-plum/25 to-transparent" />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-kf-plum text-kf-amber shadow-sm">
                  Chủ chuỗi • Quản lý
                </span>
                <div className="absolute bottom-3 left-3 flex items-center gap-2 text-white">
                  <div className="w-8 h-8 rounded-xl bg-kf-plum text-kf-amber flex items-center justify-center">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <span className="font-extrabold text-base">3. Quản trị &amp; Báo cáo</span>
                </div>
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <p className="text-sm text-kf-muted flex-1 leading-relaxed mb-4">
                  Báo cáo doanh thu 7 ngày, top món bán chạy, quản lý chi nhánh, bàn ăn &amp; xoay mã QR, thực đơn nguyên liệu và nhân sự.
                </p>
                <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-kf-plum group-hover:translate-x-1 transition">
                  Vào trang Quản trị <ArrowRight className="w-4 h-4" />
                </span>
              </div>
            </Link>
          </div>
        </section>

        {/* Food Showcase Strip */}
        <section className="space-y-3 animate-fade-up stagger-2">
          <div className="flex items-end justify-between gap-2">
            <div>
              <h2 className="text-xl font-extrabold text-kf-ink">Tinh hoa ẩm thực Việt</h2>
              <p className="text-xs text-kf-muted">
                Hình ảnh thực tế, công khai nguyên liệu &amp; gia vị ngay trên từng món ăn
              </p>
            </div>
            <Link
              to="/qr/demo"
              className="text-xs font-extrabold text-kf-crimson hover:underline shrink-0"
            >
              Xem toàn bộ thực đơn →
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
            {[
              { name: 'Phở bò tái nạm', img: APP_IMAGES.phoBo, price: '55.000đ' },
              { name: 'Bún bò Huế', img: APP_IMAGES.bunBoHue, price: '60.000đ' },
              { name: 'Cơm tấm sườn', img: APP_IMAGES.comTam, price: '58.000đ' },
              { name: 'Cơm gà xối mỡ', img: APP_IMAGES.comGa, price: '52.000đ' },
              { name: 'Cà phê sữa đá', img: APP_IMAGES.caPheSuaDa, price: '35.000đ' },
            ].map((dish) => (
              <Link
                key={dish.name}
                to="/qr/demo"
                className="group relative h-32 sm:h-36 rounded-2xl overflow-hidden shadow-card kf-card-hover"
              >
                <img
                  src={dish.img}
                  alt={dish.name}
                  className="w-full h-full object-cover group-hover:scale-110 transition duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute bottom-2.5 left-2.5 right-2.5 text-white">
                  <div className="text-xs font-extrabold leading-tight truncate">{dish.name}</div>
                  <div className="text-[11px] font-bold text-kf-amber tabular-nums">{dish.price}</div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};

export default HomePage;
