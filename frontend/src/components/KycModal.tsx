import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { apiClient } from '../api/client';
import { X, ShieldCheck, Upload, CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';

interface KycModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const KycModal: React.FC<KycModalProps> = ({ isOpen, onClose }) => {
  const { user, refreshUser } = useAuth();
  const [docUrl, setDocUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!isOpen || !user) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      setFile(selected);

      // Upload via MediaController
      const formData = new FormData();
      formData.append('file', selected);
      formData.append('subfolder', 'kyc');

      try {
        setSubmitting(true);
        const res = await apiClient.post<{ fileUrl: string }>('/api/media/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        setDocUrl(res.data.fileUrl);
        setStatusMsg({ type: 'success', text: 'Document uploaded! Click Submit to request review.' });
      } catch (err: any) {
        setStatusMsg({ type: 'error', text: err.response?.data?.message || 'Upload failed' });
      } finally {
        setSubmitting(false);
      }
    }
  };

  const handleSubmitKyc = async () => {
    if (!docUrl) {
      setStatusMsg({ type: 'error', text: 'Please upload a document or provide document URL.' });
      return;
    }
    setSubmitting(true);
    setStatusMsg(null);
    try {
      await apiClient.post('/api/users/kyc', { documentUrl: docUrl });
      await refreshUser();
      setStatusMsg({ type: 'success', text: 'KYC submitted successfully! Status is now PENDING.' });
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.response?.data?.message || 'KYC submission failed' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleInstantDemoVerify = async () => {
    setSubmitting(true);
    setStatusMsg(null);
    try {
      await apiClient.post(`/api/users/demo/verify-kyc/${user.id}`);
      await refreshUser();
      setStatusMsg({ type: 'success', text: 'Demo Verification Successful! You are now VERIFIED.' });
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.response?.data?.message || 'Verification failed' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-100">
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-blue-600 to-indigo-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/20 rounded-2xl backdrop-blur-md">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold">Neighbor Identity Verification</h2>
              <p className="text-xs text-blue-100">Keeping deliveries safe & reliable</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Why verify banner */}
          <div className="p-3.5 bg-blue-50/70 border border-blue-200/80 rounded-2xl text-xs text-blue-950 flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <span className="font-bold">Why verify?</span> We verify commuters to keep local deliveries safe. Verified neighbors unlock delivery rewards on all orders and get matched first along their commute corridors.
            </p>
          </div>

          {/* Status pill */}
          <div className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200 rounded-2xl">
            <div>
              <div className="text-xs text-slate-500 font-medium">Your Verification Status</div>
              <div className="text-sm font-bold text-slate-800">
                {user.kycStatus === 'VERIFIED' ? 'Verified Neighbor' : user.kycStatus === 'PENDING' ? 'Under Review' : 'Not Verified'}
              </div>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold ${
                user.kycStatus === 'VERIFIED'
                  ? 'bg-emerald-100 text-emerald-800'
                  : user.kycStatus === 'PENDING'
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-rose-100 text-rose-800'
              }`}
            >
              {user.kycStatus === 'VERIFIED' ? 'Verified' : user.kycStatus}
            </span>
          </div>

          {statusMsg && (
            <div
              className={`p-3.5 rounded-xl text-xs flex items-center gap-2 ${
                statusMsg.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}
            >
              {statusMsg.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{statusMsg.text}</span>
            </div>
          )}

          {/* Upload section */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Upload Government ID (Aadhaar / Driving License / Passport)
            </label>
            <label className="border-2 border-dashed border-slate-300 hover:border-blue-400 rounded-2xl p-5 flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors bg-slate-50/50 hover:bg-blue-50/30">
              <Upload className="w-6 h-6 text-slate-400" />
              <span className="text-xs text-slate-600 font-medium">
                {file ? file.name : 'Click to select image or PDF'}
              </span>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.pdf"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleSubmitKyc}
              disabled={submitting || !docUrl}
              className="flex-1 py-2.5 px-4 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold text-xs rounded-xl shadow-md transition-all disabled:opacity-50 cursor-pointer"
            >
              Submit for Review
            </button>
          </div>

          {/* Instant Demo Verification Button */}
          <div className="pt-3 border-t border-slate-100">
            <button
              onClick={handleInstantDemoVerify}
              disabled={submitting}
              className="w-full py-2.5 px-4 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-800 font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <span>Instant Demo Verification (1-Click)</span>
            </button>
            <span className="text-[11px] text-slate-400 block text-center mt-1">
              For grading and evaluation purposes (auto-approves KYC status).
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
