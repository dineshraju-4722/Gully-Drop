import React from 'react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../../layouts/PublicLayout';
import {
  ShoppingBag,
  ShieldCheck,
  MapPin,
  KeyRound,
  Wallet,
  MessageSquare,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';

const BUYER_BENEFITS = [
  {
    icon: ShieldCheck,
    title: 'Escrow protection until doorstep OTP',
    desc: 'Your item amount and delivery bounty remain locked inside your wallet escrow account until you inspect the parcel and share the 6-digit delivery OTP.',
  },
  {
    icon: MapPin,
    title: 'Real-time corridor & GPS tracking',
    desc: 'Follow active commuter transit over live WebSockets with pickup confirmation photo, drop location pin, and road polyline progress.',
  },
  {
    icon: Wallet,
    title: 'Transparent delivery fee breakdown',
    desc: 'Every order separates merchant item price from the commuter delivery bounty (base ₹20 + ₹5/km + optional vehicle surcharge) with zero hidden platform markups.',
  },
  {
    icon: MessageSquare,
    title: 'Direct order chat with participants',
    desc: 'Coordinate gate codes, shop landmarks, or handoff timing directly inside the order room instead of sharing personal phone numbers.',
  },
];

export const BuyersIntroPage: React.FC = () => {
  return (
    <PublicLayout>
      <section className="bg-white border-b border-[#E2E8E4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
              <ShoppingBag className="w-3.5 h-3.5" /> For Neighborhood Buyers
            </span>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#0E1F17] leading-tight">
              Shop local stores across town without paying dedicated-courier premiums.
            </h1>
            <p className="text-base sm:text-lg text-[#4A5D54] leading-relaxed max-w-2xl">
              Need roasted coffee beans from Indiranagar, hardware spares from SP Road, or baked goods from Koramangala? GullyDrop connects your order with an everyday commuter already heading down your street.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/register?role=BUYER"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors"
              >
                <span>Register as a Buyer</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/estimator"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-[#E2E8E4] bg-[#FAFBF9] hover:bg-white text-sm font-semibold text-[#0E1F17] transition-colors"
              >
                <span>Estimate Delivery Bounty</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#FAFBF9] border border-[#E2E8E4] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2E8E4] pb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                Sample Order Safeguard Flow
              </span>
              <span className="font-mono text-[11px] text-[#4A5D54]">Illustrative Example</span>
            </div>
            <ul className="space-y-3 text-sm text-[#0E1F17]">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>Item price &amp; delivery bounty lock cleanly in escrow before pickup.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>Commuter uploads pickup proof at the neighborhood storefront.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>Live map streams corridor movement over STOMP/WebSockets.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>Escrow releases only when you provide the 6-digit delivery OTP.</span>
              </li>
            </ul>
            <div className="pt-2 border-t border-[#E2E8E4] text-xs text-[#4A5D54]">
              Cancel anytime while <code className="font-mono bg-white px-1 rounded border border-[#E2E8E4]">PENDING</code> to immediately unlock escrow back to your available wallet balance.
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {BUYER_BENEFITS.map((item) => {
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

        <div className="mt-10 bg-[#0E1F17] text-white rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
              <KeyRound className="w-4 h-4" /> Explore With Seeded Local Catalog
            </div>
            <h3 className="font-display text-xl sm:text-2xl font-bold">
              Ready to browse local merchant inventory?
            </h3>
            <p className="text-sm text-slate-300">
              Create your buyer account or inspect the seeded portfolio workspace via quick sign-in on the login screen.
            </p>
          </div>
          <Link
            to="/login"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold shrink-0 transition-colors"
          >
            <span>Open Buyer Login</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </PublicLayout>
  );
};
