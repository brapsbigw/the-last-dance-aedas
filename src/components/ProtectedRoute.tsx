import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { AdminRoleType } from '@/types/database';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedAdminRoles?: AdminRoleType[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedAdminRoles }) => {
  const { user, adminRole, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-navy-obsidian flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-gold border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/entrar" replace />;
  }

  if (allowedAdminRoles && (!adminRole || !allowedAdminRoles.includes(adminRole))) {
    return <Navigate to="/area-pessoal" replace />;
  }

  return <>{children}</>;
};
