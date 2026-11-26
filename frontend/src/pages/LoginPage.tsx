import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { LogIn, Sparkles, AlertCircle, ArrowRight } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = (location.state as any)?.from?.pathname || '/dashboard';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Invalid email or password. Please try again.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemo = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
  };

  const showDemoControls = import.meta.env.VITE_DEMO_MODE !== 'false';

  return (
    <div className="min-h-screen bg-[#FAFBF9] text-[#0E1F17] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Brand header */}
        <div className="text-center mb-7">
          <Link to="/" className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-emerald-700 text-white font-display font-bold text-xl shadow-xs mb-3">
            GD
          </Link>
          <h1 className="font-display text-3xl font-bold text-[#0E1F17] tracking-tight">Sign in to GullyDrop</h1>
          <p className="text-[#4A5D54] text-sm mt-1">Hyperlocal delivery matched to everyday routes</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-xs p-8 border border-[#E2E8E4]">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-display text-xl font-bold text-[#0E1F17]">Welcome Back</h2>
            <span className="font-mono text-[11px] font-semibold px-2.5 py-1 bg-emerald-50 text-emerald-800 rounded-full border border-emerald-200">
              Verified Access
            </span>
          </div>

          {error && (
            <div className="mb-5 p-3.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all text-slate-800"
              />
            </div>

            <div className="flex items-center justify-between text-xs pt-1">
              <Link to="/forgot-password" className="text-emerald-700 font-semibold hover:underline">
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-2 py-3 px-4 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-semibold text-sm rounded-xl shadow-md shadow-emerald-600/25 transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>Sign In</span>
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Pre-fill Buttons (Demo Mode Only) */}
          {showDemoControls && (
            <div className="mt-6 pt-5 border-t border-[#E2E8E4]">
              <div className="flex items-center justify-between text-xs font-semibold text-[#4A5D54] mb-2">
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>Recruiter Demo Quick Fill:</span>
                </span>
                <span className="font-mono text-[10px] text-amber-700">Demo Seed</span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => handleQuickDemo('buyer@gullydrop.com', 'Password123!')}
                  className="py-1.5 px-2 bg-[#FAFBF9] hover:bg-slate-100 border border-[#E2E8E4] text-[#0E1F17] text-xs rounded-lg transition-colors font-medium text-center cursor-pointer"
                >
                  Buyer
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickDemo('seller@gullydrop.com', 'Password123!')}
                  className="py-1.5 px-2 bg-[#FAFBF9] hover:bg-slate-100 border border-[#E2E8E4] text-[#0E1F17] text-xs rounded-lg transition-colors font-medium text-center cursor-pointer"
                >
                  Seller
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickDemo('commuter@gullydrop.com', 'Password123!')}
                  className="py-1.5 px-2 bg-[#FAFBF9] hover:bg-slate-100 border border-[#E2E8E4] text-[#0E1F17] text-xs rounded-lg transition-colors font-medium text-center cursor-pointer"
                >
                  Commuter
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickDemo('admin@gullydrop.com', 'Password123!')}
                  className="py-1.5 px-2 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs rounded-lg transition-colors font-medium text-center cursor-pointer"
                >
                  Admin
                </button>
              </div>
            </div>
          )}

          <div className="mt-6 flex items-center justify-between text-xs text-slate-500">
            <Link to="/" className="text-slate-500 hover:text-slate-800 font-medium">
              ← Back to Website
            </Link>
            <div>
              Don&apos;t have an account?{' '}
              <Link to="/register" className="text-emerald-600 font-semibold hover:underline inline-flex items-center gap-0.5">
                Create account <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
