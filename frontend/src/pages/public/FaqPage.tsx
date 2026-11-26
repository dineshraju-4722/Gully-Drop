import React, { useMemo, useState } from 'react';
import { PublicLayout } from '../../layouts/PublicLayout';
import { HelpCircle, Search, ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';

interface FaqItem {
  category: 'General' | 'Buyers & Escrow' | 'Commuters' | 'Sellers';
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    category: 'General',
    question: 'How does GullyDrop differ from conventional quick-commerce delivery apps?',
    answer:
      'GullyDrop matches orders against existing daily trips published by commuters rather than operating a dedicated dark-store rider fleet. A single commuter heading along a neighborhood corridor completes both pickup and drop-off along their existing route.',
  },
  {
    category: 'General',
    question: 'Are the neighborhoods and balances shown in demo accounts real money?',
    answer:
      'No. In local/demo profiles, wallet top-ups, seeded Bengaluru neighborhood routes, and preloaded buyer/seller/commuter credentials exist strictly for functional demonstration and automated testing.',
  },
  {
    category: 'Buyers & Escrow',
    question: 'How does wallet escrow protect my order payment?',
    answer:
      'When you place an order, item amount plus delivery fee moves from your available balance to lockedEscrowBalance inside a single PostgreSQL transaction. Neither the merchant nor the commuter receives funds until your 6-digit delivery OTP and photo proof are verified at doorstep handoff.',
  },
  {
    category: 'Buyers & Escrow',
    question: 'Can I cancel an order if no commuter has picked it up yet?',
    answer:
      'Yes. Any order still in CREATED status can be cancelled by the buyer, immediately releasing the full locked escrow balance (item price plus delivery bounty) back to availableBalance.',
  },
  {
    category: 'Buyers & Escrow',
    question: 'How are delivery fees calculated?',
    answer:
      'GullyDrop suggests a delivery bounty using ₹20 base fee + ₹5 per kilometer of corridor distance + optional vehicle tier surcharge (₹0 Backpack, ₹15 Two-Wheeler Footboard, ₹35 Car Trunk), with a minimum allowed bounty of ₹10.',
  },
  {
    category: 'Commuters',
    question: 'What is the new commuter trust probation limit?',
    answer:
      'To protect merchants and buyers, new commuters must complete KYC verification and have fewer than 5 completed trips capped at orders up to ₹500 in item value. Once verified with 5+ deliveries, higher-value orders become claimable.',
  },
  {
    category: 'Commuters',
    question: 'How does PostGIS match orders along my commute corridor?',
    answer:
      'When you publish a trip, OSRM computes the road polyline (or an explicit road-factor fallback if offline) and stores it as a WGS 84 LineString. Both pickup and drop points must fall within your detour corridor radius and match your selected package capacity.',
  },
  {
    category: 'Sellers',
    question: 'How do storefronts verify the right commuter at pickup?',
    answer:
      'When an order is MATCHED, the merchant sees the assigned commuter and holds a 6-digit pickup OTP. The order advances to PICKED_UP and IN_TRANSIT only after the commuter submits that exact 6-digit pickup OTP and uploads a package pickup photo.',
  },
];

const CATEGORIES = ['All', 'General', 'Buyers & Escrow', 'Commuters', 'Sellers'] as const;

export const FaqPage: React.FC = () => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');
  const [openQuestion, setOpenQuestion] = useState<string>(FAQ_ITEMS[0].question);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => {
      const catOk = category === 'All' || item.category === category;
      const textOk =
        !q ||
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return catOk && textOk;
    });
  }, [query, category]);

  return (
    <PublicLayout>
      <section className="bg-white border-b border-[#E2E8E4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="max-w-3xl space-y-4">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
              <HelpCircle className="w-3.5 h-3.5" /> Frequently Asked Questions
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0E1F17]">
              Platform Mechanics &amp; Policy Answers
            </h1>
            <p className="text-base text-[#4A5D54] leading-relaxed">
              Search clear, technical answers about GullyDrop’s escrow model, PostGIS corridor matching, 6-digit OTP verification, and role onboarding.
            </p>
          </div>
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        {/* Search & Category Controls */}
        <div className="space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-[#4A5D54] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search escrow, OTP, KYC probation, OSRM routing..."
              aria-label="Search FAQ"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E2E8E4] bg-white focus:border-emerald-600 focus:outline-none text-sm"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                  category === cat
                    ? 'bg-emerald-700 border-emerald-700 text-white'
                    : 'bg-white border-[#E2E8E4] text-[#4A5D54] hover:text-[#0E1F17]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Accordion */}
        <div className="space-y-3">
          {filtered.length === 0 ? (
            <div className="bg-white border border-[#E2E8E4] rounded-2xl p-8 text-center text-sm text-[#4A5D54]">
              No FAQ entries matched “{query}”. Try clearing the filter or{' '}
              <Link to="/contact" className="text-emerald-700 font-semibold hover:underline">
                send an inquiry
              </Link>
              .
            </div>
          ) : (
            filtered.map((item) => {
              const isOpen = openQuestion === item.question;
              return (
                <div key={item.question} className="bg-white border border-[#E2E8E4] rounded-xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenQuestion(isOpen ? '' : item.question)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#FAFBF9] transition-colors cursor-pointer"
                    aria-expanded={isOpen}
                  >
                    <div>
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                        {item.category}
                      </span>
                      <h2 className="font-display text-base font-bold text-[#0E1F17] mt-0.5">
                        {item.question}
                      </h2>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-[#4A5D54] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 pt-1 text-sm text-[#4A5D54] leading-relaxed border-t border-[#E2E8E4]/70">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>
    </PublicLayout>
  );
};
