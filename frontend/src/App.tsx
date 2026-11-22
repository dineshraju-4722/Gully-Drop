import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { WalletProvider } from './context/WalletContext';
import { useAuth } from './hooks/useAuth';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ProtectedRoute } from './components/ProtectedRoute';
import { MainLayout } from './layouts/MainLayout';

const RoleBasedHome: React.FC = () => {
  const { user, activeRole } = useAuth();

  return (
    <MainLayout>
      <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Welcome back, {user?.fullName}!
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Active Mode: <span className="font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">{activeRole}</span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-xs text-slate-400">Trust Score</div>
              <div className="text-lg font-black text-slate-800">{user?.trustScore} / 100</div>
            </div>
            <div className="text-right pl-3 border-l border-slate-200">
              <div className="text-xs text-slate-400">Trips Completed</div>
              <div className="text-lg font-black text-slate-800">{user?.completedTripsCount}</div>
            </div>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100">
            <h2 className="text-base font-bold text-emerald-950 mb-1">Buyer Persona</h2>
            <p className="text-xs text-emerald-800/80 mb-4">Browse local inventory and place escrow-protected deliveries.</p>
            <span className="text-xs font-semibold px-2.5 py-1 bg-white text-emerald-800 rounded-lg shadow-xs">
              Instant Ordering Ready
            </span>
          </div>

          <div className="p-6 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100">
            <h2 className="text-base font-bold text-blue-950 mb-1">Seller Persona</h2>
            <p className="text-xs text-blue-800/80 mb-4">List products, generate secure pickup OTPs, and fulfill orders.</p>
            <span className="text-xs font-semibold px-2.5 py-1 bg-white text-blue-800 rounded-lg shadow-xs">
              Inventory & Fulfillment
            </span>
          </div>

          <div className="p-6 rounded-2xl bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-100">
            <h2 className="text-base font-bold text-purple-950 mb-1">Commuter Persona</h2>
            <p className="text-xs text-purple-800/80 mb-4">Publish daily commute paths, accept matched orders, and earn bounties.</p>
            <span className="text-xs font-semibold px-2.5 py-1 bg-white text-purple-800 rounded-lg shadow-xs">
              Route Corridor Matching
            </span>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <WalletProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <RoleBasedHome />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </WalletProvider>
    </AuthProvider>
  );
};

export default App;
