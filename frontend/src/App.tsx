import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { WalletProvider } from './context/WalletContext';
import { useAuth } from './hooks/useAuth';
import { HomePage } from './pages/public/HomePage';
import { HowItWorksPage } from './pages/public/HowItWorksPage';
import { BuyersIntroPage } from './pages/public/BuyersIntroPage';
import { SellersIntroPage } from './pages/public/SellersIntroPage';
import { CommutersIntroPage } from './pages/public/CommutersIntroPage';
import { EstimatorPage } from './pages/public/EstimatorPage';
import { CoveragePage } from './pages/public/CoveragePage';
import { AboutPage } from './pages/public/AboutPage';
import { ContactPage } from './pages/public/ContactPage';
import { FaqPage } from './pages/public/FaqPage';
import { HelpCenterPage } from './pages/public/HelpCenterPage';
import { TrustSafetyPage } from './pages/public/TrustSafetyPage';
import { PrivacyPolicyPage } from './pages/public/PrivacyPolicyPage';
import { TermsPage } from './pages/public/TermsPage';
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
              <Route path="/how-it-works" element={<HowItWorksPage />} />
              <Route path="/buyers" element={<BuyersIntroPage />} />
              <Route path="/sellers" element={<SellersIntroPage />} />
              <Route path="/commuters" element={<CommutersIntroPage />} />
              <Route path="/estimator" element={<EstimatorPage />} />
              <Route path="/coverage" element={<CoveragePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/faq" element={<FaqPage />} />
              <Route path="/help" element={<HelpCenterPage />} />
              <Route path="/trust-safety" element={<TrustSafetyPage />} />
              <Route path="/privacy" element={<PrivacyPolicyPage />} />
              <Route path="/terms" element={<TermsPage />} />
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
