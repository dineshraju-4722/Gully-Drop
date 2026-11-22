import React, { useState } from 'react';
import { useWallet } from '../context/WalletContext';
import { X, Wallet as WalletIcon, ArrowDownRight, ArrowUpRight, Plus, CheckCircle, Clock } from 'lucide-react';

interface WalletModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const WalletModal: React.FC<WalletModalProps> = ({ isOpen, onClose }) => {
  const { wallet, ledger, topUp, isLoading } = useWallet();
  const [customAmount, setCustomAmount] = useState<string>('500');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleTopUp = async (amt: number) => {
    if (amt <= 0) return;
    setSubmitting(true);
    setSuccessMsg(null);
    try {
      await topUp(amt);
      setSuccessMsg(`Successfully added ₹${amt.toFixed(2)} to your wallet!`);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err) {
      console.error('Top-up failed:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const getTransactionBadge = (type: string) => {
    switch (type) {
      case 'TOP_UP':
      case 'SELLER_PAYOUT':
      case 'COMMUTER_PAYOUT':
      case 'REFUND':
        return <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full text-[10px] font-bold"><ArrowDownRight className="w-3 h-3 text-emerald-600" /> Credit</span>;
      case 'ESCROW_LOCK':
        return <span className="inline-flex items-center gap-1 text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full text-[10px] font-bold"><Clock className="w-3 h-3 text-amber-600" /> Escrow Lock</span>;
      default:
        return <span className="inline-flex items-center gap-1 text-slate-700 bg-slate-50 px-2 py-0.5 rounded-full text-[10px] font-bold"><ArrowUpRight className="w-3 h-3 text-slate-600" /> Debit</span>;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-100 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-emerald-600 to-teal-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/20 rounded-2xl backdrop-blur-md">
              <WalletIcon className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold">GullyDrop Safe Wallet</h2>
              <p className="text-xs text-emerald-100">Zero-risk escrow settlement</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Explainer Callout */}
        <div className="mx-6 mt-4 p-3.5 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl text-xs text-emerald-900 flex items-start gap-2.5">
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <span className="font-bold">How escrow protects you:</span> Payment is safely reserved when you order. The store and neighbor courier receive their payout only after you verify the delivery with your secret 4-digit code.
          </p>
        </div>

        {/* Balance cards */}
        <div className="p-6 pb-2 grid grid-cols-2 gap-4">
          <div className="bg-emerald-50/80 border border-emerald-100 rounded-2xl p-4">
            <span className="text-xs font-semibold text-emerald-700 block mb-1">
              Available Balance
            </span>
            <div className="text-2xl font-black text-emerald-950">
              ₹{wallet?.availableBalance != null ? Number(wallet.availableBalance).toFixed(2) : '0.00'}
            </div>
            <span className="text-[11px] text-emerald-600">Ready for instant orders & payout</span>
          </div>

          <div className="bg-amber-50/80 border border-amber-100 rounded-2xl p-4">
            <span className="text-xs font-semibold text-amber-700 block mb-1">
              Protected in Escrow
            </span>
            <div className="text-2xl font-black text-amber-950">
              ₹{wallet?.lockedEscrowBalance != null ? Number(wallet.lockedEscrowBalance).toFixed(2) : '0.00'}
            </div>
            <span className="text-[11px] text-amber-600">Reserved for orders in transit</span>
          </div>
        </div>

        {/* Quick Top-Up */}
        <div className="p-6 py-4 border-b border-slate-100">
          <h3 className="text-xs font-bold text-slate-700 mb-3">
            Add Demo Funds (Instant Top-Up)
          </h3>
          <div className="flex items-center gap-2">
            {[500, 1000, 2000].map((amt) => (
              <button
                key={amt}
                disabled={submitting}
                onClick={() => handleTopUp(amt)}
                className="flex-1 py-2 px-3 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 border border-slate-200 text-slate-700 hover:text-emerald-800 rounded-xl text-xs font-bold transition-all disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1"
              >
                <Plus className="w-3 h-3" /> ₹{amt}
              </button>
            ))}
          </div>

          {successMsg && (
            <div className="mt-3 p-2 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}
        </div>

        {/* Ledger History */}
        <div className="flex-1 overflow-y-auto p-6 pt-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
            Ledger Audit Trail ({ledger.length} entries)
          </h3>
          {ledger.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-400">
              No transactions recorded yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {ledger.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 hover:bg-slate-100/70 transition-colors"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-800">
                        {tx.transactionType.replace('_', ' ')}
                      </span>
                      {getTransactionBadge(tx.transactionType)}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {tx.referenceNote || 'Standard transaction'} • {new Date(tx.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div className={`text-sm font-bold ${
                    tx.transactionType === 'ESCROW_LOCK' ? 'text-amber-700' : 'text-emerald-700'
                  }`}>
                    {tx.transactionType === 'ESCROW_LOCK' ? '-' : '+'}₹{Number(tx.amount).toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
