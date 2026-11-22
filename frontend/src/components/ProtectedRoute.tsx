import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Role } from '../types';

interface ProtectedRouteProps {
  children: React.ReactElement;
  requiredRole?: Role;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, requiredRole }) => {
  const { user, token, activeRole } = useAuth();
  const location = useLocation();

  if (!token || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requiredRole && !user.roles.includes(requiredRole)) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
        <div className="bg-amber-50 border border-amber-200 text-amber-800 p-6 rounded-2xl max-w-md">
          <h2 className="text-xl font-bold mb-2">Role Access Required</h2>
          <p className="text-sm mb-4">
            You need the <span className="font-semibold">{requiredRole}</span> role to access this area.
          </p>
          <p className="text-xs text-amber-700">
            You can enable this role from your profile or switch your active persona in the top navigation.
          </p>
        </div>
      </div>
    );
  }

  return children;
};
