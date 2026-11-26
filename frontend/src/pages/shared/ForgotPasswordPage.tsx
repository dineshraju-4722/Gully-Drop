import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../api/client';
import { ArrowLeft, KeyRound, CheckCircle2, AlertCircle } from 'lucide-react';

export const ForgotPasswordPage: React.FC = () => {
  const [step, setStep] = useState<'request' | 'reset' | 'done'>('request');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [demoHint, setDemoHint] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleRequestToken = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiClient.post<{ status: string; demoResetToken?: string }>('/api/auth/forgot-password', { email });
      if (res.data?.demoResetToken) {
        setToken(res.data.demoResetToken);
        setDemoHint(`Local/demo profile generated token cleanly: ${res.data.demoResetToken}`);
      }
      setStep('reset');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to generate password reset token.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await apiClient.post('/api/auth/reset-password', { token, newPassword });
      setStep('done');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Invalid or expired reset token.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFBF9] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white border border-[#E2E8E4] rounded-2xl p-8 space-y-5 shadow-xs">
        <Link to="/login" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A5D54] hover:text-[#0E1F17]">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
        </Link>

        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-[#0E1F17]">Password Recovery</h1>
            <p className="text-xs text-[#4A5D54]">Single-use expiring password reset token workflow</p>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {step === 'request' && (
          <form onSubmit={handleRequestToken} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Registered Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8E4] text-sm"
              />
            </div>
            <button type="submit" disabled={submitting} className="w-full py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-semibold cursor-pointer">
              {submitting ? 'Generating...' : 'Request Reset Token'}
            </button>
          </form>
        )}

        {step === 'reset' && (
          <form onSubmit={handleReset} className="space-y-4">
            {demoHint && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 font-mono break-all">
                {demoHint}
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold mb-1">Reset Token</label>
              <input required value={token} onChange={(e) => setToken(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8E4] text-sm font-mono" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">New Password (min 8 characters)</label>
              <input type="password" required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8E4] text-sm" />
            </div>
            <button type="submit" disabled={submitting} className="w-full py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-semibold cursor-pointer">
              {submitting ? 'Resetting...' : 'Set New Password'}
            </button>
          </form>
        )}

        {step === 'done' && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-950 flex items-center gap-2 font-semibold">
              <CheckCircle2 className="w-5 h-5 text-emerald-700" />
              <span>Your password has been reset cleanly.</span>
            </div>
            <Link to="/login" className="block text-center py-2.5 rounded-xl bg-[#0E1F17] text-white text-sm font-semibold">
              Sign In Now
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};
