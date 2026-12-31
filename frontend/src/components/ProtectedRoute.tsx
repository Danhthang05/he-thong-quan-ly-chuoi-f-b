import React from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { Permission, Role } from '../types/api';
import { ROLE_META } from '../utils/rbac';

interface ProtectedRouteProps {
  allowedRoles?: Role[];
  requiredPermissions?: Permission[];
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  allowedRoles,
  requiredPermissions,
  children,
}) => {
  const { user, token, hasAnyPermission } = useAuth();
  const location = useLocation();

  if (!user || !token) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  const roleOk = !allowedRoles || allowedRoles.includes(user.role);
  const permOk = !requiredPermissions || hasAnyPermission(requiredPermissions);

  if (!roleOk || !permOk) {
    const fallback = user.role === 'SUPER_ADMIN' || user.role === 'BRANCH_MANAGER' ? '/admin' : '/staff';
    const roleMeta = ROLE_META[user.role];

    return (
      <div className="min-h-screen bg-kf-cream flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 shadow-lift text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-kf-blush text-kf-crimson flex items-center justify-center mx-auto">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-extrabold text-kf-ink">403 — Không có quyền truy cập</h1>
          <p className="text-sm text-kf-muted leading-relaxed">
            Tài khoản <span className="font-bold text-kf-ink">{user.username}</span> với vai trò{' '}
            <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-bold ${roleMeta.badgeClass}`}>
              {roleMeta.shortLabel}
            </span>{' '}
            không được cấp quyền vào khu vực này theo chính sách RBAC.
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <Link
              to={fallback}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-kf-plum text-kf-amber font-bold text-sm hover:bg-kf-plumSoft transition"
            >
              <ArrowLeft className="w-4 h-4" /> Về khu vực của tôi
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
