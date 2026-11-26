import React from 'react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../../layouts/PublicLayout';
import {
  ShieldCheck,
  KeyRound,
  Camera,
  Lock,
  UserCheck,
  Bike,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';

const SAFETY_CONTROLS = [
  {
    icon: Lock,
    title: 'Atomic PostgreSQL Escrow Ledger',
    rule: 'Every order moves itemAmount + deliveryFee into lockedEscrowBalance inside a transactional boundary and appends immutable ledger entries.',
  },
  {
    icon: KeyRound,
    title: 'Dual 6-Digit OTP Secret Checks',
    rule: 'Pickup requires the seller’s 6-digit pickup OTP (MATCHED → PICKED_UP / IN_TRANSIT); settlement requires the buyer’s 6-digit delivery OTP (IN_TRANSIT → DELIVERED / COMPLETED).',
  },
  {
    icon: Camera,
    title: 'Mandatory Photographic Proof',
    rule: 'Backend DTO validation rejects pickup or doorstep OTP verification without a non-blank uploaded proof photograph URL.',
  },
  {
    icon: UserCheck,
    title: 'KYC & Probation Order Ceiling',
    rule: 'TrustService restricts commuters who lack approved KYC or hold fewer than 5 completed deliveries from accepting orders above ₹500 item value.',
  },
  {
    icon: Bike,
    title: 'Stationary-Only Commuter Interaction',
    rule: 'Route publication happens before departure and proof capture happens while parked. Live tracking requires explicit browser location consent.',
  },
  {
    icon: ShieldCheck,
    title: 'Strict Role & Ownership Enforcement',
    rule: 'Non-owners cannot view private profile fields (email, KYC document URLs), mutate another seller’s inventory, or claim unassigned roles like ADMIN.',
  },
];

export const TrustSafetyPage: React.FC = () => {
  return (
    <PublicLayout>
      <section className="bg-white border-b border-[#E2E8E4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="max-w-3xl space-y-4">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
              <ShieldCheck className="w-3.5 h-3.5" /> Trust &amp; Safety Engineering
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0E1F17]">
              Programmatic Safeguards Built Into Every Delivery
            </h1>
            <p className="text-base text-[#4A5D54] leading-relaxed">
              Safety on peer-assisted neighborhood delivery cannot rely on goodwill alone. GullyDrop enforces financial escrow, cryptographic OTP validation, media proof requirements, and new-partner value limits directly on the server.
            </p>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {SAFETY_CONTROLS.map((ctrl) => {
            const Icon = ctrl.icon;
            return (
              <div key={ctrl.title} className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="font-display text-base font-bold text-[#0E1F17]">{ctrl.title}</h2>
                <p className="text-sm text-[#4A5D54] leading-relaxed">{ctrl.rule}</p>
              </div>
            );
          })}
        </div>

        <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-sm text-amber-950 space-y-1">
              <div className="font-bold">Reporting a security or delivery concern</div>
              <p className="text-xs leading-relaxed">
                Signed-in users can report issues within individual order workspaces, and visitors can submit reports cleanly through our public intake form.
              </p>
            </div>
          </div>
          <Link
            to="/contact"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0E1F17] text-white text-xs font-semibold shrink-0"
          >
            <span>Report Concern</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>
    </PublicLayout>
  );
};
