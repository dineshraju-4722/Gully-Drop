import React from 'react';
import { PublicLayout } from '../../layouts/PublicLayout';
import { DeliveryFeeEstimator } from '../../components/DeliveryFeeEstimator';
import { Calculator, Info, ShieldCheck } from 'lucide-react';

export const EstimatorPage: React.FC = () => {
  return (
    <PublicLayout>
      <section className="bg-white border-b border-[#E2E8E4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="max-w-3xl space-y-4">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
              <Calculator className="w-3.5 h-3.5" /> Transparent Bounty Calculator
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0E1F17]">
              Interactive Delivery Fee Estimator
            </h1>
            <p className="text-base text-[#4A5D54] leading-relaxed">
              Query GullyDrop’s live backend estimator endpoint (<code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">POST /api/public/estimate-fee</code>) to preview OSRM route distance, travel duration, and recommended commuter delivery bounty between reference neighborhoods.
            </p>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7">
          <DeliveryFeeEstimator />
        </div>

        <aside className="lg:col-span-5 space-y-5">
          <div className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0E1F17]">
              Pricing Formula Specification
            </h2>
            <div className="bg-[#FAFBF9] border border-[#E2E8E4] rounded-xl p-4 font-mono text-xs text-[#0E1F17] space-y-1.5">
              <div>bounty = baseFee + (distanceKm × ratePerKm) + tierSurcharge</div>
              <div className="text-[#4A5D54]">baseFee = ₹20.00</div>
              <div className="text-[#4A5D54]">ratePerKm = ₹5.00 / km</div>
              <div className="text-[#4A5D54]">tierSurcharge = ₹0 (Backpack) | ₹15 (2W) | ₹35 (Car)</div>
              <div className="text-[#4A5D54]">minimumAllowedFee = ₹10.00</div>
            </div>
            <p className="text-sm text-[#4A5D54] leading-relaxed">
              When buyers place an order, they may accept this suggested delivery bounty or propose a custom fee of ₹10 or higher to attract commuters traveling nearby.
            </p>
          </div>

          <div className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0E1F17]">
              <Info className="w-4 h-4 text-emerald-700" />
              <span>Routing Accuracy Disclosure</span>
            </div>
            <p className="text-xs text-[#4A5D54] leading-relaxed">
              GullyDrop always distinguishes live OSRM road-graph distances (<code className="font-mono">OSRM_LIVE</code>) from heuristic fallback estimates (<code className="font-mono">ROAD_FACTOR_ESTIMATE</code>) if an external routing server is unreachable.
            </p>
          </div>

          <div className="bg-emerald-50/60 border border-emerald-200 rounded-2xl p-5 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <p className="text-xs text-emerald-950 leading-relaxed">
              All neighborhood drop-downs in this public estimator represent illustrative Bengaluru reference coordinates for architecture evaluation.
            </p>
          </div>
        </aside>
      </section>
    </PublicLayout>
  );
};
