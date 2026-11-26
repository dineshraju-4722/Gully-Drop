import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { WalletProvider } from './context/WalletContext';
import { useAuth } from './hooks/useAuth';
import { HomePage } from './pages/public/HomePage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { BuyerDashboard } from './pages/BuyerDashboard';
import { SellerDashboard } from './pages/SellerDashboard';
import { CommuterDashboard } from './pages/CommuterDashboard';
import { OrderTrackingPage } from './pages/OrderTrackingPage';
import { ProtectedRoute } from './components/ProtectedRoute';
import { MainLayout } from './layouts/MainLayout';
import { ErrorBoundary } from './components/ErrorBoundary';

const RoleBasedHome: React.FC = () => {
  const { activeRole } = useAuth();

  return (
    <MainLayout>
      {activeRole === 'BUYER' && <BuyerDashboard />}
      {activeRole === 'SELLER' && <SellerDashboard />}
      {activeRole === 'COMMUTER' && <CommuterDashboard />}
    </MainLayout>
  );
};

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <WalletProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <RoleBasedHome />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/tracking/:orderId"
                element={
                  <ProtectedRoute>
                    <MainLayout>
                      <OrderTrackingPage />
                    </MainLayout>
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </WalletProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
};

export default App;
