import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth';
import { ProtectedRoute } from './components/ProtectedRoute';

const HomePage = lazy(() => import('./pages/HomePage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const CustomerQrPage = lazy(() => import('./pages/customer/CustomerQrPage'));
const StaffPosPage = lazy(() => import('./pages/staff/StaffPosPage'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));

const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500 text-sm">
    Đang tải...
  </div>
);

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />

            {/* Luồng 1: Khách hàng (Public QR - không cần đăng nhập) */}
            <Route path="/qr/:qrSecret" element={<CustomerQrPage />} />
            <Route path="/order/:qrSecret" element={<CustomerQrPage />} />

            {/* Luồng 2: Nhân viên (Thu ngân POS & Bếp KDS) */}
            <Route
              path="/staff/*"
              element={
                <ProtectedRoute
                  allowedRoles={['CASHIER', 'KITCHEN_STAFF', 'BRANCH_MANAGER', 'SUPER_ADMIN']}
                  requiredPermissions={['ORDER_VIEW', 'SESSION_VIEW']}
                >
                  <StaffPosPage />
                </ProtectedRoute>
              }
            />

            {/* Luồng 3: Admin (Chủ chuỗi & Quản lý chi nhánh) */}
            <Route
              path="/admin/*"
              element={
                <ProtectedRoute
                  allowedRoles={['SUPER_ADMIN', 'BRANCH_MANAGER']}
                  requiredPermissions={['REPORT_VIEW', 'USER_VIEW']}
                >
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
