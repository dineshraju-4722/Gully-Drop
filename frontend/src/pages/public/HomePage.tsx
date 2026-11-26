import React from 'react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../../layouts/PublicLayout';
import { DeliveryFeeEstimator } from '../../components/DeliveryFeeEstimator';
import {
  MapPin,
  ShieldCheck,
  KeyRound,
  Wallet,
  Route,
  Store,
  ShoppingBag,
  Bike,
  ArrowRight,
  CheckCircle2,
  Lock,
} from 'lucide-react';

export const HomePage: React.FC = () => {
  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="border-b border-[#E2E8E4] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-[#0E1F17] leading-[1.08]">
              Neighborhood deliveries carried along journeys already happening.
            </h1>

            <p className="text-base sm:text-lg text-[#4A5D54] leading-relaxed max-w-xl">
              GullyDrop connects local shops, nearby buyers, and everyday commuters traveling the same city corridor. No dedicated gig fleet, no inflated aggregator markups—every handoff is protected by escrow and 6-digit dual-OTP verification.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold shadow-xs transition-colors"
              >
                <span>Create Free Account</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#E2E8E4] hover:border-emerald-600 bg-[#FAFBF9] text-[#0E1F17] text-sm font-semibold transition-colors"
              >
                <span>Try Interactive Demo</span>
              </Link>
              <Link
                to="/how-it-works"
                className="px-3 py-3 text-sm font-semibold text-emerald-800 hover:underline"
              >
                See How Matching Works
              </Link>
            </div>

            <div className="pt-4 border-t border-[#E2E8E4] grid grid-cols-3 gap-4 text-xs text-[#4A5D54]">
              <div>
                <div className="font-semibold text-[#0E1F17]">3,000m Corridor</div>
                <div>PostGIS geography match</div>
              </div>
              <div>
                <div className="font-semibold text-[#0E1F17]">Escrow Locked</div>
                <div>Settled only at drop-off</div>
              </div>
              <div>
                <div className="font-semibold text-[#0E1F17]">Dual 6-Digit OTP</div>
                <div>Photo proof on handover</div>
              </div>
            </div>
          </div>

          {/* Route Corridor Interactive Illustration Card */}
          <div className="lg:col-span-6">
            <div className="bg-[#FAFBF9] border border-[#E2E8E4] rounded-2xl p-6 shadow-sm space-y-5">
              <div className="flex items-center justify-between border-b border-[#E2E8E4] pb-4">
                <div>
                  <div className="text-sm font-display font-bold text-[#0E1F17]">
                    Corridor Match Mechanics
                  </div>
                  <div className="text-xs text-[#4A5D54]">
                    Illustrative Demonstration Scenario • Indiranagar → Koramangala
                  </div>
                </div>
                <span className="text-[11px] font-mono font-semibold px-2.5 py-1 rounded-md bg-emerald-100 text-emerald-900">
                  ST_DWithin ≤ 3km
                </span>
              </div>

              {/* Clean SVG Corridor Topology Diagram */}
              <div className="bg-white border border-[#E2E8E4] rounded-xl p-4">
                <svg
                  viewBox="0 0 560 220"
                  className="w-full h-auto"
                  role="img"
                  aria-label="Diagram showing a commuter travel corridor capturing a nearby store pickup and buyer drop within a 3km buffer"
                >
                  {/* 3km Corridor Envelope */}
                  <path
                    d="M 55 155 Q 250 75 505 55"
                    fill="none"
                    stroke="#D1FAE5"
                    strokeWidth="76"
                    strokeLinecap="round"
                  />
                  {/* Main Commuter Trajectory */}
                  <path
                    d="M 55 155 Q 250 75 505 55"
                    fill="none"
                    stroke="#059669"
                    strokeWidth="4"
                    strokeDasharray="8 6"
                  />
                  {/* Detour Loop */}
                  <path
                    d="M 165 114 L 220 162 L 365 124 L 405 70"
                    fill="none"
                    stroke="#D97706"
                    strokeWidth="3"
                  />
                  {/* Commuter Origin */}
                  <circle cx="55" cy="155" r="10" fill="#064E3B" />
                  <text x="20" y="185" fontSize="11" fontWeight="600" fill="#0E1F17">Commuter Start</text>

                  {/* Store Pickup */}
                  <circle cx="220" cy="162" r="9" fill="#2563EB" />
                  <text x="172" y="190" fontSize="11" fontWeight="600" fill="#1E40AF">Local Bakery</text>
                  <text x="172" y="204" fontSize="10" fill="#4A5D54">Pickup OTP #1</text>

                  {/* Buyer Drop */}
                  <circle cx="365" cy="124" r="9" fill="#D97706" />
                  <text x="328" y="152" fontSize="11" fontWeight="600" fill="#92400E">Buyer Drop-off</text>
                  <text x="328" y="166" fontSize="10" fill="#4A5D54">Delivery OTP #2</text>

                  {/* Commuter Destination */}
                  <circle cx="505" cy="55" r="10" fill="#064E3B" />
                  <text x="415" y="34" fontSize="11" fontWeight="600" fill="#0E1F17">Commuter Destination</text>

                  {/* Buffer Legend */}
                  <text x="215" y="42" fontSize="10" fontWeight="600" fill="#065F46">
                    3,000m Spatial Match Buffer
                  </text>
                </svg>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-white border border-[#E2E8E4]">
                  <div className="text-[#4A5D54]">1. Item Escrow</div>
                  <div className="font-semibold text-[#0E1F17] tabular-nums mt-0.5">₹220.00 + ₹40.00 fee</div>
                </div>
                <div className="p-3 rounded-lg bg-white border border-[#E2E8E4]">
                  <div className="text-[#4A5D54]">2. Detour Gate</div>
                  <div className="font-semibold text-[#0E1F17] tabular-nums mt-0.5">OSRM Check ≤ Tolerance</div>
                </div>
                <div className="p-3 rounded-lg bg-white border border-[#E2E8E4]">
                  <div className="text-[#4A5D54]">3. Instant Settlement</div>
                  <div className="font-semibold text-emerald-700 tabular-nums mt-0.5">Seller + Commuter Paid</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How GullyDrop Works (4 Steps) */}
      <section className="py-16 lg:py-20 border-b border-[#E2E8E4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display text-3xl font-bold text-[#0E1F17]">
              How crowd-sourced corridor delivery works
            </h2>
            <p className="text-sm sm:text-base text-[#4A5D54] mt-2">
              Every order transitions cleanly through deterministic state verification and ledger-backed escrow.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: Wallet,
                title: 'Order & Escrow Lock',
                desc: 'Buyers order from nearby shops. Funds for the item and commuter bounty are locked atomically in escrow.',
              },
              {
                icon: Route,
                title: 'Corridor & Detour Match',
                desc: 'PostGIS finds parcels along a commuter’s active trajectory; OSRM validates driving detours against their limit.',
              },
              {
                icon: KeyRound,
                title: 'Store Pickup Verification',
                desc: 'Seller shares a 6-digit Pickup OTP. The commuter confirms parcel collection with photographic proof.',
              },
              {
                icon: CheckCircle2,
                title: 'Drop OTP & Payout',
                desc: 'Buyer shares their 6-digit Delivery OTP upon receipt, unlocking instant payouts to both merchant and commuter.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="bg-white border border-[#E2E8E4] rounded-xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-center mb-4">
                    <item.icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display font-bold text-lg text-[#0E1F17] mb-2">{item.title}</h3>
                  <p className="text-sm text-[#4A5D54] leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Fee Estimator */}
      <section className="py-16 lg:py-20 bg-white border-b border-[#E2E8E4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl font-bold text-[#0E1F17]">
                Transparent delivery pricing before you order
              </h2>
              <p className="text-sm sm:text-base text-[#4A5D54] mt-1">
                Base fee + distance along corridor + vehicle space needed. No surge pricing multipliers.
              </p>
            </div>
            <Link to="/estimator" className="text-sm font-semibold text-emerald-700 hover:underline inline-flex items-center gap-1">
              Open Full Estimator <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <DeliveryFeeEstimator compact />
        </div>
      </section>

      {/* Three Participant Roles */}
      <section className="py-16 lg:py-20 border-b border-[#E2E8E4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display text-3xl font-bold text-[#0E1F17]">
              One account, three ways to participate
            </h2>
            <p className="text-sm sm:text-base text-[#4A5D54] mt-2">
              Shop locally, fulfill orders from your store, or offset commute costs—all protected under the same trust system.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white border border-[#E2E8E4] rounded-2xl p-7 flex flex-col justify-between">
              <div>
                <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center mb-5">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <h3 className="font-display font-bold text-xl text-[#0E1F17]">Neighborhood Buyers</h3>
                <p className="text-sm text-[#4A5D54] mt-2 leading-relaxed">
                  Browse local bakeries, groceries, pharmacies, and bookshops. Track live handoffs on the map and release payment only when your order arrives safely.
                </p>
              </div>
              <Link
                to="/buyers"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
              >
                <span>Explore Buyer Guide</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="bg-white border border-[#E2E8E4] rounded-2xl p-7 flex flex-col justify-between">
              <div>
                <div className="w-11 h-11 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center mb-5">
                  <Store className="w-5 h-5" />
                </div>
                <h3 className="font-display font-bold text-xl text-[#0E1F17]">Local Merchants & Sellers</h3>
                <p className="text-sm text-[#4A5D54] mt-2 leading-relaxed">
                  Receive 100% of your listed item price without aggregator commission cuts. Hand packed orders to KYC-verified commuters using a 6-digit handover code.
                </p>
              </div>
              <Link
                to="/sellers"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800"
              >
                <span>Explore Seller Portal</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="bg-white border border-[#E2E8E4] rounded-2xl p-7 flex flex-col justify-between">
              <div>
                <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center mb-5">
                  <Bike className="w-5 h-5" />
                </div>
                <h3 className="font-display font-bold text-xl text-[#0E1F17]">Daily Commuters</h3>
                <p className="text-sm text-[#4A5D54] mt-2 leading-relaxed">
                  Publish your daily ride path, vehicle space tier, and detour limit. Earn direct wallet payouts carrying compatible parcels already along your commute.
                </p>
              </div>
              <Link
                to="/commuters"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-amber-800 hover:text-amber-900"
              >
                <span>Explore Commuter Guide</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Safety & Trust Summary Band */}
      <section className="py-16 lg:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-10">
          <div className="max-w-2xl space-y-4">
            <h2 className="font-display text-3xl font-bold text-[#0E1F17]">
              Engineered around custody verification and privacy
            </h2>
            <p className="text-sm sm:text-base text-[#4A5D54] leading-relaxed">
              Every GullyDrop transfer requires identity-verified couriers, progressive trust gates for high-value orders, phone-number masking in chat, and atomic PostgreSQL wallet ledgers.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-sm text-[#0E1F17]">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>KYC gate required before delivery acceptance</span>
              </div>
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>Starter limit (&lt;5 trips capped at ₹500)</span>
              </div>
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>BCrypt-hashed dual 6-digit OTPs + photos</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>Masking of personal phone numbers in DTOs</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/trust-safety"
              className="px-5 py-3 rounded-xl border border-[#E2E8E4] hover:border-emerald-600 text-sm font-semibold text-[#0E1F17] transition-colors"
            >
              Read Trust & Safety Architecture
            </Link>
            <Link
              to="/register"
              className="px-5 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors"
            >
              Join GullyDrop
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
