import React from 'react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../../layouts/PublicLayout';
import {
  LifeBuoy,
  ShieldCheck,
  Calculator,
  HelpCircle,
  Mail,
  KeyRound,
  MapPin,
  ArrowRight,
  Wallet,
} from 'lucide-react';

const HELP_GUIDES = [
  {
    icon: Wallet,
    title: 'Wallet & Escrow Troubleshooting',
    summary: 'Inspect available vs locked escrow balances and cancel unassigned CREATED orders to unlock funds.',
    to: '/faq',
    cta: 'Read Escrow Rules',
  },
  {
    icon: KeyRound,
    title: '6-Digit OTP Handoff Guide',
    summary: 'Understand when pickup OTP transitions MATCHED orders to PICKED_UP / IN_TRANSIT and when delivery OTP settles funds.',
    to: '/how-it-works',
    cta: 'View Handoff Sequence',
  },
  {
    icon: ShieldCheck,
    title: 'KYC Approval & Trust Caps',
    summary: 'Review document upload rules, commuter verification requirements, and the 5-trip / ₹500 probation limit.',
    to: '/trust-safety',
    cta: 'Inspect Safety Policy',
  },
  {
    icon: MapPin,
    title: 'Corridor Geometry & Estimates',
    summary: 'Learn how ST_DWithin corridor width affects order matching and test pickup-to-drop bounty pricing.',
    to: '/estimator',
    cta: 'Open Fee Estimator',
  },
];

export const HelpCenterPage: React.FC = () => {
  return (
    <PublicLayout>
      <section className="bg-white border-b border-[#E2E8E4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="max-w-3xl space-y-4">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
              <LifeBuoy className="w-3.5 h-3.5" /> GullyDrop Help Centre
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0E1F17]">
              Guides &amp; Participant Documentation
            </h1>
            <p className="text-base text-[#4A5D54] leading-relaxed">
              Practical reference guides for buyers, storefront owners, and commuting partners navigating GullyDrop workflows.
            </p>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {HELP_GUIDES.map((guide) => {
            const Icon = guide.icon;
            return (
              <Link
                key={guide.title}
                to={guide.to}
                className="group bg-white border border-[#E2E8E4] hover:border-emerald-600 rounded-2xl p-6 flex flex-col justify-between space-y-4 transition-colors"
              >
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h2 className="font-display text-lg font-bold text-[#0E1F17] group-hover:text-emerald-800">
                    {guide.title}
                  </h2>
                  <p className="text-sm text-[#4A5D54] leading-relaxed">{guide.summary}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                  <span>{guide.cta}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            );
          })}
        </div>

        <div className="bg-white border border-[#E2E8E4] rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <h2 className="font-display text-xl font-bold text-[#0E1F17]">
              Need direct support or architecture clarification?
            </h2>
            <p className="text-sm text-[#4A5D54]">
              Browse categorized answers in the FAQ or submit a tracked inquiry directly to our platform intake log.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/faq"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E2E8E4] bg-[#FAFBF9] hover:bg-white text-sm font-semibold text-[#0E1F17]"
            >
              <HelpCircle className="w-4 h-4" />
              <span>Browse FAQ</span>
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold"
            >
              <Mail className="w-4 h-4" />
              <span>Contact Support</span>
            </Link>
            <Link
              to="/estimator"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E2E8E4] text-sm font-semibold text-[#0E1F17]"
            >
              <Calculator className="w-4 h-4" />
              <span>Estimator</span>
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
