import React from 'react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../../layouts/PublicLayout';
import {
  MapPin,
  ShieldCheck,
  Database,
  Layers,
  GitBranch,
  ArrowRight,
  Compass,
} from 'lucide-react';

const ENGINEERING_PILLARS = [
  {
    icon: MapPin,
    title: 'PostGIS Spatial Geometry First',
    desc: 'Trips are stored as WGS 84 LineStrings in PostgreSQL/PostGIS and matched with ST_DWithin and JTS DistanceOp corridor buffers rather than approximate postcode lookup tables.',
  },
  {
    icon: ShieldCheck,
    title: 'Single-Transaction Escrow Ledger',
    desc: 'Wallet credits, escrow locks, cancellation releases, and final payouts update balances inside ACID PostgreSQL transactions accompanied by immutable ledger records.',
  },
  {
    icon: Database,
    title: 'Explicit Routing Provenance',
    desc: 'Whenever an OSRM server is live, distance and polyline geometry reflect actual street routing (OSRM_LIVE). Offline fallbacks are clearly tagged ROAD_FACTOR_ESTIMATE.',
  },
  {
    icon: Layers,
    title: 'Multi-Role Account Flexibility',
    desc: 'Real urban participants shop on Monday, commute on Tuesday, and manage neighborhood inventory later — GullyDrop treats Buyer, Seller, and Commuter capabilities as composable roles.',
  },
];

export const AboutPage: React.FC = () => {
  return (
    <PublicLayout>
      <section className="bg-white border-b border-[#E2E8E4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="max-w-3xl space-y-5">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
              <Compass className="w-3.5 h-3.5" /> About GullyDrop
            </span>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#0E1F17] leading-tight">
              Neighborhood logistics powered by existing urban journeys.
            </h1>
            <p className="text-base sm:text-lg text-[#4A5D54] leading-relaxed">
              GullyDrop explores a pragmatic alternative to idle courier fleets: connecting independent local merchants and nearby buyers with verified commuters already traveling along intersecting neighborhood corridors.
            </p>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-14">
        {/* Core Design Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {ENGINEERING_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div key={pillar.title} className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="font-display text-lg font-bold text-[#0E1F17]">{pillar.title}</h2>
                <p className="text-sm text-[#4A5D54] leading-relaxed">{pillar.desc}</p>
              </div>
            );
          })}
        </div>

        {/* Architecture & Portfolio Honesty Panel */}
        <div className="bg-white border border-[#E2E8E4] rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-700">
              <GitBranch className="w-4 h-4" /> Platform Scope &amp; Portfolio Transparency
            </div>
            <h2 className="font-display text-2xl font-bold text-[#0E1F17]">
              Built as a verifiable full-stack engineering platform
            </h2>
            <p className="text-sm text-[#4A5D54] leading-relaxed">
              Every user flow on GullyDrop — JWT role authentication, wallet escrow locks, spatial corridor matching, dual 6-digit OTP verification, file uploads, and STOMP WebSocket GPS/chat streaming — runs against real backend APIs backed by PostgreSQL/PostGIS and Redis.
            </p>
            <p className="text-sm text-[#4A5D54] leading-relaxed">
              Where demonstration seeds exist (for example, sample Bengaluru neighborhood corridors, seeded merchants, and quick demo accounts), they are labeled explicitly as illustrative reference data rather than fabricated commercial delivery volume.
            </p>
          </div>

          <div className="lg:col-span-5 bg-[#FAFBF9] border border-[#E2E8E4] rounded-xl p-5 space-y-3">
            <h3 className="font-display text-sm font-bold text-[#0E1F17] uppercase tracking-wider">
              Verified Technology Stack
            </h3>
            <ul className="space-y-2 text-xs text-[#4A5D54] font-mono">
              <li className="flex justify-between"><span>Backend Runtime</span><span className="text-[#0E1F17]">Java 21 / Spring Boot 3.4</span></li>
              <li className="flex justify-between"><span>Spatial Store</span><span className="text-[#0E1F17]">PostgreSQL 16 + PostGIS</span></li>
              <li className="flex justify-between"><span>Cache &amp; Realtime</span><span className="text-[#0E1F17]">Redis 7 + STOMP/SockJS</span></li>
              <li className="flex justify-between"><span>Routing Engine</span><span className="text-[#0E1F17]">OSRM + JTS Geometry</span></li>
              <li className="flex justify-between"><span>Frontend Client</span><span className="text-[#0E1F17]">React 19 + TS + Tailwind</span></li>
            </ul>
            <div className="pt-3 border-t border-[#E2E8E4]">
              <Link
                to="/how-it-works"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
              >
                <span>Inspect system workflow</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
