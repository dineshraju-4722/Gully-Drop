import React from 'react';
import { PublicLayout } from '../../layouts/PublicLayout';
import { Scale } from 'lucide-react';

export const TermsPage: React.FC = () => {
  return (
    <PublicLayout>
      <section className="bg-white border-b border-[#E2E8E4]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-800 mb-4">
            <Scale className="w-3.5 h-3.5" /> DRAFT DOCUMENT — PORTFOLIO DEMONSTRATION
          </span>
          <h1 className="font-display text-3xl font-bold text-[#0E1F17]">
            Terms of Service (Draft)
          </h1>
          <p className="mt-2 text-sm text-[#4A5D54]">
            Operating principles governing Buyers, Local Merchants, and Commuters on GullyDrop.
          </p>
        </div>
      </section>

      <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 text-sm text-[#4A5D54] leading-relaxed">
        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-[#0E1F17]">1. Escrow Lock &amp; Settlement Rules</h2>
          <p>
            Buyers lock the sum of item amount and delivery bounty in wallet escrow upon order creation. Orders cancelled while still in CREATED status unlock full escrow funds back to available balance. Once delivered with valid 6-digit buyer OTP verification and photographic proof, the platform settles item amount to the merchant and delivery fee to the commuter.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-[#0E1F17]">2. Commuter Eligibility &amp; Road Conduct</h2>
          <p>
            Commuters must maintain approved KYC standing and obey probation caps (maximum ₹500 order item value until completing 5 deliveries). Commuters agree never to interact with delivery proof or OTP screens while operating a moving vehicle.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-[#0E1F17]">3. Storefront Accuracy</h2>
          <p>
            Sellers are responsible for accurate storefront coordinates, package tier classifications (BACKPACK, TWO_WHEELER_FOOTBOARD, CAR_TRUNK), and counter pickup OTP verification prior to releasing inventory.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-[#0E1F17]">4. Non-Commercial Demonstration Disclaimer</h2>
          <p>
            Seeded demo credentials, sample neighborhood corridors, and demonstration wallet top-up flows reflect portfolio simulation scenarios rather than binding financial transactions.
          </p>
        </section>
      </article>
    </PublicLayout>
  );
};
