import React, { useState } from 'react';
import { apiClient } from '../api/client';
import { X, KeyRound, Camera, CheckCircle2, AlertCircle, Upload } from 'lucide-react';

interface OtpVerificationModalProps {
  isOpen: boolean;
  orderId: number;
  otpType: 'PICKUP' | 'DELIVERY';
  onClose: () => void;
  onSuccess: () => void;
}

export const OtpVerificationModal: React.FC<OtpVerificationModalProps> = ({
  isOpen,
  orderId,
  otpType,
  onClose,
  onSuccess,
}) => {
  const [otp, setOtp] = useState<string>('');
  const [photoUrl, setPhotoUrl] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);

      const formData = new FormData();
      formData.append('file', file);
      formData.append('subfolder', 'proofs');

      try {
        setUploading(true);
        const res = await apiClient.post<{ fileUrl: string }>('/api/media/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        setPhotoUrl(res.data.fileUrl);
      } catch (err: any) {
        setErrorMsg(err.response?.data?.message || 'Failed to upload verification photo');
      } finally {
        setUploading(false);
      }
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(otp.trim())) {
      setErrorMsg('Please enter the exact 6-digit OTP code.');
      return;
    }
    if (!photoUrl.trim()) {
      setErrorMsg('Please upload a handover verification photo before submitting.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    const endpoint =
      otpType === 'PICKUP'
        ? `/api/deliveries/${orderId}/verify-pickup`
        : `/api/deliveries/${orderId}/verify-delivery`;

    try {
      await apiClient.post(endpoint, {
        otp: otp.trim(),
        photoUrl: photoUrl.trim(),
      });

      setSuccessMsg(
        otpType === 'PICKUP'
          ? 'Pickup verified! Package is now in transit.'
          : 'Delivery completed! Escrow payment has been settled to your wallet.'
      );

      setTimeout(() => {
        onSuccess();
      }, 1500);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Invalid OTP code. Please verify with participant.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-100">
        {/* Header */}
        <div className={`p-6 text-white flex items-center justify-between ${
          otpType === 'PICKUP' ? 'bg-gradient-to-r from-blue-600 to-indigo-700' : 'bg-gradient-to-r from-emerald-600 to-teal-700'
        }`}>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/20 rounded-2xl backdrop-blur-md">
              <KeyRound className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold">
                {otpType === 'PICKUP' ? 'Store Package Handover' : 'Customer Delivery Handover'}
              </h2>
              <p className="text-xs opacity-90">
                {otpType === 'PICKUP' ? 'Confirm parcel collection from shop' : 'Confirm customer received the package'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleVerify} className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {otpType === 'PICKUP' ? 'Enter the secret handover code from shopkeeper' : 'Enter the secret delivery code from customer'}
            </label>
            <input
              type="text"
              required
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              placeholder="e.g. 234567"
              className="w-full text-center tracking-widest text-2xl font-black px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-emerald-500 focus:bg-white text-slate-800 font-mono"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              {otpType === 'PICKUP'
                ? 'Ask the shopkeeper for the 6-digit Pickup Handover Code shown on their dashboard.'
                : 'Ask the customer for the 6-digit Secret Drop Code shown on their orders screen.'}
            </p>
          </div>

          {/* Photo Evidence Upload */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Package Photo Proof (Required)
            </label>
            <label className="border-2 border-dashed border-slate-200 hover:border-emerald-400 rounded-2xl p-4 flex flex-col items-center justify-center gap-1.5 cursor-pointer bg-slate-50/50 hover:bg-emerald-50/20 transition-all">
              <Camera className="w-5 h-5 text-slate-400" />
              <span className="text-xs text-slate-600 font-medium truncate max-w-xs">
                {selectedFile ? selectedFile.name : 'Take or upload photo of package'}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
            {photoUrl && (
              <span className="text-[11px] text-emerald-600 font-semibold mt-1 block">
                Photo attached successfully!
              </span>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting || uploading}
            className={`w-full py-3 text-white font-bold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-2 ${
              otpType === 'PICKUP'
                ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/20'
                : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
            }`}
          >
            {submitting ? 'Verifying Cryptographic OTP...' : 'Confirm & Proceed'}
          </button>
        </form>
      </div>
    </div>
  );
};
