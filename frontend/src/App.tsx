import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, AuthContext } from './context/AuthContext';
import { useAuth } from './hooks/useAuth';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ProtectedRoute } from './components/ProtectedRoute';

const RoleBasedHome: React.FC = () => {
  const { user, activeRole } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 border border-slate-100">
        <div className="w-16 h-16 bg-emerald-100 text-emerald-700 rounded-2xl flex items-center justify-center mx-auto mb-4 font-bold text-2xl shadow-inner">
          GD
        </div>
        <h1 className="text-2xl font-bold text-slate-800">Welcome, {user?.fullName}!</h1>
        <p className="text-sm text-slate-500 mt-1">Logged in as active persona: <span className="font-semibold text-emerald-600">{activeRole}</span></p>

        <div className="mt-6 p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-left space-y-1.5 text-slate-600">
          <div><span className="font-semibold text-slate-800">Email:</span> {user?.email}</div>
          <div><span className="font-semibold text-slate-800">Roles:</span> {user?.roles.join(', ')}</div>
          <div><span className="font-semibold text-slate-800">KYC Status:</span> {user?.kycStatus}</div>
          <div><span className="font-semibold text-slate-800">Trust Score:</span> {user?.trustScore}</div>
        </div>
      </div>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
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
    </AuthProvider>
  );
};

export default App;
