import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { WalletProvider } from './context/WalletContext';
import { CartProvider } from './context/CartContext';
import { ToastProvider } from './context/ToastContext';
import { useAuth } from './hooks/useAuth';
import { HomePage } from './pages/public/HomePage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ProtectedRoute } from './components/ProtectedRoute';
import { MainLayout } from './layouts/MainLayout';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ForbiddenPage, NotFoundPage, ServerErrorPage } from './pages/shared/ErrorPages';

// Code-split secondary public & workspace routes for lean landing bundle sizes
const HowItWorksPage = lazy(() => import('./pages/public/HowItWorksPage').then((m) => ({ default: m.HowItWorksPage })));
const BuyersIntroPage = lazy(() => import('./pages/public/BuyersIntroPage').then((m) => ({ default: m.BuyersIntroPage })));
const SellersIntroPage = lazy(() => import('./pages/public/SellersIntroPage').then((m) => ({ default: m.SellersIntroPage })));
const CommutersIntroPage = lazy(() => import('./pages/public/CommutersIntroPage').then((m) => ({ default: m.CommutersIntroPage })));
const EstimatorPage = lazy(() => import('./pages/public/EstimatorPage').then((m) => ({ default: m.EstimatorPage })));
const CoveragePage = lazy(() => import('./pages/public/CoveragePage').then((m) => ({ default: m.CoveragePage })));
const AboutPage = lazy(() => import('./pages/public/AboutPage').then((m) => ({ default: m.AboutPage })));
const ContactPage = lazy(() => import('./pages/public/ContactPage').then((m) => ({ default: m.ContactPage })));
const FaqPage = lazy(() => import('./pages/public/FaqPage').then((m) => ({ default: m.FaqPage })));
const HelpCenterPage = lazy(() => import('./pages/public/HelpCenterPage').then((m) => ({ default: m.HelpCenterPage })));
const TrustSafetyPage = lazy(() => import('./pages/public/TrustSafetyPage').then((m) => ({ default: m.TrustSafetyPage })));
const PrivacyPolicyPage = lazy(() => import('./pages/public/PrivacyPolicyPage').then((m) => ({ default: m.PrivacyPolicyPage })));
const TermsPage = lazy(() => import('./pages/public/TermsPage').then((m) => ({ default: m.TermsPage })));

const BuyerDashboard = lazy(() => import('./pages/BuyerDashboard').then((m) => ({ default: m.BuyerDashboard })));
const MarketplacePage = lazy(() => import('./pages/buyer/MarketplacePage').then((m) => ({ default: m.MarketplacePage })));
const ProductDetailsPage = lazy(() => import('./pages/buyer/ProductDetailsPage').then((m) => ({ default: m.ProductDetailsPage })));
const SellerStorefrontPage = lazy(() => import('./pages/buyer/SellerStorefrontPage').then((m) => ({ default: m.SellerStorefrontPage })));
const CartPage = lazy(() => import('./pages/buyer/CartPage').then((m) => ({ default: m.CartPage })));
const WishlistPage = lazy(() => import('./pages/buyer/WishlistPage').then((m) => ({ default: m.WishlistPage })));
const SavedAddressesPage = lazy(() => import('./pages/buyer/SavedAddressesPage').then((m) => ({ default: m.SavedAddressesPage })));
const CheckoutPage = lazy(() => import('./pages/buyer/CheckoutPage').then((m) => ({ default: m.CheckoutPage })));
const OrdersHistoryPage = lazy(() => import('./pages/buyer/OrdersHistoryPage').then((m) => ({ default: m.OrdersHistoryPage })));
const OrderDetailsPage = lazy(() => import('./pages/buyer/OrderDetailsPage').then((m) => ({ default: m.OrderDetailsPage })));
const SellerDashboard = lazy(() => import('./pages/SellerDashboard').then((m) => ({ default: m.SellerDashboard })));
const CommuterDashboard = lazy(() => import('./pages/CommuterDashboard').then((m) => ({ default: m.CommuterDashboard })));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard').then((m) => ({ default: m.AdminDashboard })));
const OrderTrackingPage = lazy(() => import('./pages/OrderTrackingPage').then((m) => ({ default: m.OrderTrackingPage })));

const NotificationsPage = lazy(() => import('./pages/shared/NotificationsPage').then((m) => ({ default: m.NotificationsPage })));
const ProfileSettingsPage = lazy(() => import('./pages/shared/ProfileSettingsPage').then((m) => ({ default: m.ProfileSettingsPage })));
const ForgotPasswordPage = lazy(() => import('./pages/shared/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })));

const PageLoader: React.FC = () => (
  <div className="min-h-[60vh] flex items-center justify-center bg-[#FAFBF9] text-xs font-mono text-[#4A5D54]">
    Loading view...
  </div>
);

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
                <Suspense fallback={<PageLoader />}>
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
                </Suspense>
              </BrowserRouter>
            </CartProvider>
          </WalletProvider>
        </ToastProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
};

export default App;
