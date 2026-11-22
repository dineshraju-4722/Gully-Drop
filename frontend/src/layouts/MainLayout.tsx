import React, { useState } from 'react';
import { Navbar } from '../components/Navbar';
import { WalletModal } from '../components/WalletModal';
import { KycModal } from '../components/KycModal';

interface MainLayoutProps {
  children: React.ReactNode;
}

export const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [kycModalOpen, setKycModalOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar
        onOpenWallet={() => setWalletModalOpen(true)}
        onOpenKyc={() => setKycModalOpen(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {children}
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-400">
        GullyDrop © 2026 — Crowd-Sourced Hyperlocal Delivery Network • Real-time PostGIS corridor matching & escrow
      </footer>

      {/* Global Modals */}
      <WalletModal
        isOpen={walletModalOpen}
        onClose={() => setWalletModalOpen(false)}
      />
      <KycModal
        isOpen={kycModalOpen}
        onClose={() => setKycModalOpen(false)}
      />
    </div>
  );
};
