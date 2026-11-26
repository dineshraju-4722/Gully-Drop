import React from 'react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../../layouts/PublicLayout';
import {
  MapPin,
  Route,
  ShieldCheck,
  KeyRound,
  Camera,
  Wallet,
  ArrowRight,
  GitCompareArrows,
  CheckCircle2,
  Clock,
} from 'lucide-react';

const LIFECYCLE_STEPS = [
  {
    code: '01',
    title: 'Buyer places a hyperlocal order',
    actor: 'BUYER -> ESCROW LOCK',
    icon: Wallet,
    summary:
      'The buyer selects a neighborhood store item, sets a delivery drop coordinate, selects a package tier, and locks the combined item amount plus delivery bounty into Escrow inside PostgreSQL in a single atomic transaction.',
    detail:
      'No separate payment gateway charge leaves the buyer unguarded: funds move cleanly from availableBalance to lockedEscrowBalance with an immutable ledger entry.',
  },
  {
    code: '02',
    title: 'Commuter publishes an existing trip corridor',
    actor: 'COMMUTER -> OSRM + POSTGIS',
    icon: Route,
    summary:
      'Before heading out for work or college, a commuter sets origin and destination coordinates, departure time, capacity tier (Backpack, Two-Wheeler Footboard, or Car Boot), and detour tolerance.',
    detail:
      'Backend OSRM routing computes the actual road polyline (or labels a 1.3x urban road-factor estimate when offline) and persists a WGS 84 LineString in PostGIS.',
  },
  {
    code: '03',
    title: 'Spatial matching finds along-the-way pickups',
    actor: 'ST_DWITHIN + JTS DISTANCEOP',
    icon: GitCompareArrows,
    summary:
      'SpatialMatchingService queries orders whose pickup and drop points both fall within the trip corridor radius and evaluates true perpendicular distances along the commuter route polyline.',
    detail:
      'Orders stay visible only when package tier fits the commuter’s vehicle capacity and KYC/trust guardrails permit acceptance.',
  },
  {
    code: '04',
    title: 'Dual 6-digit OTP and photo handoffs',
    actor: 'PICKUP OTP -> TRANSIT -> DELIVERY OTP',
    icon: KeyRound,
    summary:
      'At the storefront, the commuter verifies pickup using a 6-digit pickup OTP and proof-photo URL before status becomes IN_TRANSIT. At drop-off, the buyer provides the 6-digit delivery OTP and the commuter submits delivery photo proof.',
    detail:
      'Upon valid OTP verification, Escrow releases the item payout to the seller wallet and the delivery bounty to the commuter wallet immediately.',
  },
];

const PACKAGE_TIERS = [
  {
    tier: 'BACKPACK',
    label: 'Backpack / Metro Carry',
    examples: 'Books, specialty coffee bags, electronics accessories, medicines',
    surcharge: '₹0 tier surcharge',
  },
  {
    tier: 'TWO_WHEELER_FOOTBOARD',
    label: 'Two-Wheeler Footboard',
    examples: 'Groceries, multi-item tiffin bags, medium hardware packages',
    surcharge: '₹15 tier surcharge',
  },
  {
    tier: 'CAR_BOOT',
    label: 'Car Boot / Hatch Trunk',
    examples: 'Bulky household items, grouped boxes, fragile homeware crates',
    surcharge: '₹35 tier surcharge',
  },
];

export const HowItWorksPage: React.FC = () => {
  return (
    <PublicLayout>
      <section className="bg-white border-b border-[#E2E8E4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="max-w-3xl space-y-5">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
              <MapPin className="w-3.5 h-3.5" /> Architecture of a Corridor Delivery
            </span>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#0E1F17] leading-tight">
              One existing commute replaces two dedicated dispatch trips.
            </h1>
            <p className="text-base sm:text-lg text-[#4A5D54] leading-relaxed">
              Instead of dispatching empty dark-store riders across busy intersections, GullyDrop matches open merchant orders against verified commuters already traveling from neighborhood A to neighborhood B.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/estimator"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors"
              >
                <span>Try the Delivery Estimator</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/coverage"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#E2E8E4] bg-[#FAFBF9] hover:bg-white text-sm font-semibold text-[#0E1F17] transition-colors"
              >
                <span>Inspect Demo Corridors</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Four-Stage Operational Workflow */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
        <div className="max-w-2xl mb-10">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0E1F17]">
            End-to-end state flow enforced by backend APIs
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#4A5D54]">
            Every status transition — from <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">PENDING</code> to{' '}
            <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">ASSIGNED</code>,{' '}
            <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">IN_TRANSIT</code>, and{' '}
            <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">DELIVERED</code> — requires deterministic validation.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {LIFECYCLE_STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.code}
                className="bg-white border border-[#E2E8E4] rounded-2xl p-6 sm:p-7 flex flex-col justify-between space-y-5"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md">
                      STEP {step.code}
                    </span>
                    <span className="font-mono text-[11px] text-[#4A5D54] tracking-wide">
                      {step.actor}
                    </span>
                  </div>
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-lg font-bold text-[#0E1F17]">{step.title}</h3>
                      <p className="mt-1.5 text-sm text-[#4A5D54] leading-relaxed">{step.summary}</p>
                    </div>
                  </div>
                </div>
                <div className="pt-4 border-t border-[#E2E8E4] text-xs text-slate-600 leading-relaxed">
                  {step.detail}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Escrow & OTP Verification Strip */}
      <section className="bg-white border-y border-[#E2E8E4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-3">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-700">
              <ShieldCheck className="w-4 h-4" /> Financial & Physical Safeguards
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0E1F17]">
              Why neither merchant nor commuter takes unbacked risk
            </h2>
            <p className="text-sm text-[#4A5D54] leading-relaxed">
              Dual-party escrow and 6-digit OTP verification ensure money settles only when physical custody changes hands with photographic evidence.
            </p>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-[#FAFBF9] border border-[#E2E8E4] space-y-2">
              <KeyRound className="w-5 h-5 text-emerald-700" />
              <h3 className="text-sm font-bold text-[#0E1F17]">Dual 6-Digit OTPs</h3>
              <p className="text-xs text-[#4A5D54] leading-relaxed">
                Separate numeric OTP secrets for seller pickup confirmation and buyer doorstep delivery confirmation.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#FAFBF9] border border-[#E2E8E4] space-y-2">
              <Camera className="w-5 h-5 text-emerald-700" />
              <h3 className="text-sm font-bold text-[#0E1F17]">Mandatory Photo Proof</h3>
              <p className="text-xs text-[#4A5D54] leading-relaxed">
                Both handoffs store uploaded package proof images before escrow state transitions execute.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#FAFBF9] border border-[#E2E8E4] space-y-2">
              <Clock className="w-5 h-5 text-emerald-700" />
              <h3 className="text-sm font-bold text-[#0E1F17]">Trust Probation Rules</h3>
              <p className="text-xs text-[#4A5D54] leading-relaxed">
                New commuters stay capped at orders up to ₹500 item value until completing 5 verified deliveries and KYC approval.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Package Tier Reference */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0E1F17]">
              Package capacity matching rules
            </h2>
            <p className="mt-1 text-sm text-[#4A5D54]">
              Orders match only with commuters whose transport mode carries at least the requested tier.
            </p>
          </div>
          <Link
            to="/register"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
          >
            <span>Create an account</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {PACKAGE_TIERS.map((item) => (
            <div key={item.tier} className="bg-white border border-[#E2E8E4] rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                  {item.tier}
                </span>
                <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                  {item.surcharge}
                </span>
              </div>
              <h3 className="font-display text-base font-bold text-[#0E1F17]">{item.label}</h3>
              <p className="text-xs text-[#4A5D54] leading-relaxed">{item.examples}</p>
              <div className="flex items-center gap-1.5 text-xs text-emerald-800 pt-1">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Validated automatically during trip matching</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </PublicLayout>
  );
};
