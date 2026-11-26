import React from 'react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../../layouts/PublicLayout';
import {
  Bike,
  Route,
  ShieldCheck,
  Wallet,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';

const VEHICLE_PROFILES = [
  {
    mode: 'Metro / Walk / Bicycle + Backpack',
    tier: 'BACKPACK',
    typicalFit: 'Light books, medicine packs, small electronics, specialty groceries',
    surchargeAdded: '+ ₹0 package surcharge',
  },
  {
    mode: 'Scooter / Motorcycle Footboard',
    tier: 'TWO_WHEELER_FOOTBOARD',
    typicalFit: 'Medium boxes, multi-bag grocery pickups, tiffin crates',
    surchargeAdded: '+ ₹15 package surcharge to bounty',
  },
  {
    mode: 'Car / Hatchback Trunk',
    tier: 'CAR_TRUNK',
    typicalFit: 'Large parcels, bulky appliances, stacked multi-store bags',
    surchargeAdded: '+ ₹35 package surcharge to bounty',
  },
];

export const CommutersIntroPage: React.FC = () => {
  return (
    <PublicLayout>
      <section className="bg-white border-b border-[#E2E8E4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
              <Bike className="w-3.5 h-3.5" /> For Daily Commuters
            </span>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#0E1F17] leading-tight">
              Offset your daily fuel or transit pass without riding out of your way.
            </h1>
            <p className="text-base sm:text-lg text-[#4A5D54] leading-relaxed max-w-2xl">
              Publish your regular office, campus, or return commute with your chosen corridor width. GullyDrop surfaces only packages whose pickup and drop points sit inside your route buffer.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/register?role=COMMUTER"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors"
              >
                <span>Join as Commuter Partner</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/estimator"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-[#E2E8E4] bg-[#FAFBF9] hover:bg-white text-sm font-semibold text-[#0E1F17] transition-colors"
              >
                <span>Preview Sample Bounties</span>
              </Link>
            </div>
          </div>

          {/* Illustrative Sample Formula Card */}
          <div className="lg:col-span-5 bg-[#FAFBF9] border border-[#E2E8E4] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2E8E4] pb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                Illustrative Bounty Example
              </span>
              <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800">
                Sample Math Only
              </span>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-[#4A5D54]">
                <span>Example Corridor Distance</span>
                <span className="font-mono font-medium text-[#0E1F17] tabular-nums">6.0 km</span>
              </div>
              <div className="flex justify-between text-[#4A5D54]">
                <span>Base Commuter Bounty</span>
                <span className="font-mono font-medium text-[#0E1F17] tabular-nums">₹20.00</span>
              </div>
              <div className="flex justify-between text-[#4A5D54]">
                <span>Distance Component (₹5 × 6 km)</span>
                <span className="font-mono font-medium text-[#0E1F17] tabular-nums">₹30.00</span>
              </div>
              <div className="flex justify-between text-[#4A5D54]">
                <span>Two-Wheeler Footboard Tier</span>
                <span className="font-mono font-medium text-[#0E1F17] tabular-nums">₹15.00</span>
              </div>
              <div className="flex justify-between pt-3 border-t border-[#E2E8E4] font-bold text-[#0E1F17]">
                <span>Illustrative Single-Order Payout</span>
                <span className="font-mono text-emerald-700 tabular-nums">₹65.00</span>
              </div>
            </div>
            <p className="text-[11px] text-[#4A5D54] leading-relaxed">
              This calculation strictly reflects the backend `DeliveryEstimateService` formula rather than historical average earnings.
            </p>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-12">
        {/* Trust & KYC Probation Rules */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-3">
            <ShieldCheck className="w-6 h-6 text-emerald-700" />
            <h2 className="font-display text-lg font-bold text-[#0E1F17]">KYC &amp; New-Partner Cap</h2>
            <p className="text-sm text-[#4A5D54] leading-relaxed">
              Commuters must submit KYC verification before accepting orders. New commuters with fewer than 5 completed trips can claim packages up to ₹500 item value to build neighborhood trust safely.
            </p>
          </div>
          <div className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-3">
            <Route className="w-6 h-6 text-emerald-700" />
            <h2 className="font-display text-lg font-bold text-[#0E1F17]">You Control Detour Limits</h2>
            <p className="text-sm text-[#4A5D54] leading-relaxed">
              Adjust your spatial corridor radius (default 3,000 meters). Both pickup and destination points are measured perpendicularly against your route polyline before an order matches.
            </p>
          </div>
          <div className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-3">
            <Wallet className="w-6 h-6 text-emerald-700" />
            <h2 className="font-display text-lg font-bold text-[#0E1F17]">Stationary Safety Rule</h2>
            <p className="text-sm text-[#4A5D54] leading-relaxed">
              Accept matched orders and photograph handoffs strictly when parked safely at storefronts or drop locations. Never interact with handoff controls while riding or driving.
            </p>
          </div>
        </div>

        {/* Vehicle Compatibility Table */}
        <div className="bg-white border border-[#E2E8E4] rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E2E8E4] flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#0E1F17]">
              Supported Commuter Capacity Tiers
            </h2>
            <span className="text-xs text-[#4A5D54]">Hierarchical capacity compatibility</span>
          </div>
          <div className="divide-y divide-[#E2E8E4]">
            {VEHICLE_PROFILES.map((row) => (
              <div key={row.tier} className="px-6 py-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                <div className="md:col-span-4 font-semibold text-sm text-[#0E1F17] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>{row.mode}</span>
                </div>
                <div className="md:col-span-5 text-xs text-[#4A5D54]">{row.typicalFit}</div>
                <div className="md:col-span-3 md:text-right font-mono text-xs font-semibold text-emerald-700">
                  {row.surchargeAdded}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Safety Callout */}
        <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-sm text-amber-950">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <strong>Road-safety design principle:</strong> Commuter workflows are designed for pre-trip route planning and stationary handoffs. Live GPS sharing uses browser permission explicitly and offers stationary progress updates without gamified speed incentives.
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
