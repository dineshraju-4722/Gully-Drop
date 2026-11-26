import React from 'react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../../layouts/PublicLayout';
import {
  Store,
  KeyRound,
  Wallet,
  Package,
  MapPin,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';

const SELLER_FEATURES = [
  {
    icon: Store,
    title: 'Zero fleet leases or commission bloat',
    desc: 'Publish storefront inventory with fixed storefront coordinates. Buyers fund their own commuter bounty separately from your item price.',
  },
  {
    icon: KeyRound,
    title: 'Verified pickup OTP before dispatch',
    desc: 'Never hand stock over blindly: view the assigned commuter’s name, trust verification status, and verify their 6-digit pickup OTP at the counter.',
  },
  {
    icon: Wallet,
    title: 'Guaranteed ledger settlement',
    desc: 'Order funds are verified and locked in escrow before commuter assignment, guaranteeing immediate merchant credit upon doorstep confirmation.',
  },
  {
    icon: Package,
    title: 'Catalog sizing by commuter capacity',
    desc: 'Assign Backpack, Two-Wheeler Footboard, or Car Boot capacity tags so bulky crates only match commuters with suitable vehicles.',
  },
];

export const SellersIntroPage: React.FC = () => {
  return (
    <PublicLayout>
      <section className="bg-white border-b border-[#E2E8E4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
              <Store className="w-3.5 h-3.5" /> For Local Merchants &amp; Independent Stores
            </span>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#0E1F17] leading-tight">
              Reach buyers across neighborhood corridors without maintaining delivery riders.
            </h1>
            <p className="text-base sm:text-lg text-[#4A5D54] leading-relaxed max-w-2xl">
              Independent bookstores, specialty roasters, hardware counters, and local bakeries list directly on GullyDrop. Passing commuters pick up counter orders during their regular travel hours.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/register?role=SELLER"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors"
              >
                <span>Register Storefront Partner</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/how-it-works"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-[#E2E8E4] bg-[#FAFBF9] hover:bg-white text-sm font-semibold text-[#0E1F17] transition-colors"
              >
                <span>Review Dispatch Protocol</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#FAFBF9] border border-[#E2E8E4] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2E8E4] pb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                Merchant Dispatch Steps
              </span>
              <span className="font-mono text-[11px] text-[#4A5D54]">Storefront Flow</span>
            </div>
            <ol className="space-y-3 text-sm text-[#0E1F17]">
              <li className="flex items-start gap-2.5">
                <span className="font-mono text-xs font-bold bg-emerald-700 text-white w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5">1</span>
                <span>Publish products pinned to your exact PostGIS shop latitude/longitude.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="font-mono text-xs font-bold bg-emerald-700 text-white w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5">2</span>
                <span>Receive escrowed buyer orders matched to passing commuter corridors.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="font-mono text-xs font-bold bg-emerald-700 text-white w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5">3</span>
                <span>Share your 6-digit pickup OTP when the commuter photographs and collects the package.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="font-mono text-xs font-bold bg-emerald-700 text-white w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5">4</span>
                <span>Receive full item amount in your wallet ledger automatically on buyer OTP verification.</span>
              </li>
            </ol>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {SELLER_FEATURES.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="font-display text-lg font-bold text-[#0E1F17]">{item.title}</h2>
                <p className="text-sm text-[#4A5D54] leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-10 bg-white border border-[#E2E8E4] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <MapPin className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-display text-base font-bold text-[#0E1F17]">
                Multi-role storefront support
              </h3>
              <p className="text-sm text-[#4A5D54]">
                Already registered as a buyer? Account holders can hold Buyer, Seller, or Commuter roles seamlessly under one verified identity.
              </p>
            </div>
          </div>
          <Link
            to="/register?role=SELLER"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800 shrink-0"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Open Storefront Registration</span>
          </Link>
        </div>
      </section>
    </PublicLayout>
  );
};
