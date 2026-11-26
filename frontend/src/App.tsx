import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { WalletProvider } from './context/WalletContext';
import { CartProvider } from './context/CartContext';
import { ToastProvider } from './context/ToastContext';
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
import { MarketplacePage } from './pages/buyer/MarketplacePage';
import { ProductDetailsPage } from './pages/buyer/ProductDetailsPage';
import { SellerStorefrontPage } from './pages/buyer/SellerStorefrontPage';
import { CartPage } from './pages/buyer/CartPage';
import { WishlistPage } from './pages/buyer/WishlistPage';
import { SavedAddressesPage } from './pages/buyer/SavedAddressesPage';
import { CheckoutPage } from './pages/buyer/CheckoutPage';
import { OrdersHistoryPage } from './pages/buyer/OrdersHistoryPage';
import { OrderDetailsPage } from './pages/buyer/OrderDetailsPage';
import { SellerDashboard } from './pages/SellerDashboard';
import { CommuterDashboard } from './pages/CommuterDashboard';
import { AdminDashboard } from './pages/AdminDashboard';
import { NotificationsPage } from './pages/shared/NotificationsPage';
import { ProfileSettingsPage } from './pages/shared/ProfileSettingsPage';
import { ForgotPasswordPage } from './pages/shared/ForgotPasswordPage';
import { ForbiddenPage, NotFoundPage, ServerErrorPage } from './pages/shared/ErrorPages';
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
      {activeRole === 'ADMIN' && <AdminDashboard />}
    </MainLayout>
  );
};

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ToastProvider>
          <WalletProvider>
            <CartProvider>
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
              <Route path="/marketplace" element={<MarketplacePage />} />
              <Route path="/categories/:category" element={<MarketplacePage />} />
              <Route path="/products/:id" element={<ProductDetailsPage />} />
              <Route path="/stores/:sellerId" element={<SellerStorefrontPage />} />
              <Route path="/cart" element={<ProtectedRoute><CartPage /></ProtectedRoute>} />
              <Route path="/wishlist" element={<ProtectedRoute><WishlistPage /></ProtectedRoute>} />
              <Route path="/addresses" element={<ProtectedRoute><SavedAddressesPage /></ProtectedRoute>} />
              <Route path="/checkout" element={<ProtectedRoute><CheckoutPage /></ProtectedRoute>} />
              <Route path="/orders" element={<ProtectedRoute><OrdersHistoryPage /></ProtectedRoute>} />
              <Route path="/orders/:orderId" element={<ProtectedRoute><OrderDetailsPage /></ProtectedRoute>} />
              <Route path="/seller" element={<ProtectedRoute><MainLayout><SellerDashboard /></MainLayout></ProtectedRoute>} />
              <Route path="/commuter" element={<ProtectedRoute><MainLayout><CommuterDashboard /></MainLayout></ProtectedRoute>} />
              <Route path="/admin" element={<ProtectedRoute requiredRole="ADMIN"><MainLayout><AdminDashboard /></MainLayout></ProtectedRoute>} />
              <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute><ProfileSettingsPage /></ProtectedRoute>} />
              <Route path="/settings" element={<ProtectedRoute><ProfileSettingsPage /></ProtectedRoute>} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/403" element={<ForbiddenPage />} />
              <Route path="/500" element={<ServerErrorPage />} />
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
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </BrowserRouter>
          </CartProvider>
        </WalletProvider>
        </ToastProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
};

export default App;
