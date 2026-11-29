import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { ForbiddenPage } from '../pages/shared/ErrorPages';
export const ProtectedRoute = ({ children, requiredRole }) => {
    const { user, token } = useAuth();
    const location = useLocation();
    if (!token || !user) {
        return <Navigate to="/login" state={{ from: location }} replace/>;
    }
    if (requiredRole && !user.roles.includes(requiredRole)) {
        return <ForbiddenPage />;
    }
    return children;
};
