import React from 'react';
import { PublicLayout } from '../../layouts/PublicLayout';
import { FileText } from 'lucide-react';

export const PrivacyPolicyPage: React.FC = () => {
  return (
    <PublicLayout>
      <section className="bg-white border-b border-[#E2E8E4]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-800 mb-4">
            <FileText className="w-3.5 h-3.5" /> DRAFT DOCUMENT — PORTFOLIO DEMONSTRATION
          </span>
          <h1 className="font-display text-3xl font-bold text-[#0E1F17]">
            Privacy Policy (Draft)
          </h1>
          <p className="mt-2 text-sm text-[#4A5D54]">
            Last updated for GullyDrop 2.0 platform architecture review.
          </p>
        </div>
      </section>

      <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 text-sm text-[#4A5D54] leading-relaxed">
        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-[#0E1F17]">1. Account &amp; Authentication Data</h2>
          <p>
            GullyDrop stores account full name, email address, phone number, role assignments (BUYER, SELLER, COMMUTER, ADMIN), and BCrypt-hashed credentials. Private contact details and KYC references are excluded from public profile projections for non-owners.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-[#0E1F17]">2. Spatial &amp; Corridor Telemetry</h2>
          <p>
            Merchant store pins, buyer delivery drop coordinates, and commuter corridor origin/destination LineStrings are stored in PostgreSQL/PostGIS to perform <code className="font-mono text-xs bg-slate-100 px-1 rounded">ST_DWithin</code> corridor matching. Real-time GPS coordinates shared during active deliveries are cached in Redis with temporary retention and transmitted only to the active order’s topic subscribers.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-[#0E1F17]">3. Proof Media &amp; Wallet Ledgers</h2>
          <p>
            Pickup photos, doorstep proof images, KYC verification documents, and wallet escrow ledger records are retained solely for handoff auditing and dispute resolution.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-[#0E1F17]">4. Demonstration Notice</h2>
          <p>
            This draft policy accompanies a software engineering portfolio implementation and does not constitute formal legal counsel for a production consumer entity.
          </p>
        </section>
      </article>
    </PublicLayout>
  );
};
