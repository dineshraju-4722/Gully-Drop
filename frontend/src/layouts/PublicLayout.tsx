import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Menu, X, ArrowRight, ShieldCheck, MapPin, ChevronDown } from 'lucide-react';

interface PublicLayoutProps {
  children: React.ReactNode;
}

export const PublicLayout: React.FC<PublicLayoutProps> = ({ children }) => {
  const { user, token } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [solutionsOpen, setSolutionsOpen] = useState(false);

  const isAuthenticated = Boolean(user && token);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-emerald-700 font-semibold' : 'text-slate-600 hover:text-slate-950'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBF9] text-[#0E1F17]">
      {/* Sticky Commercial Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E2E8E4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-lg bg-emerald-700 text-white font-display font-bold text-base flex items-center justify-center shadow-xs">
              GD
            </div>
            <div>
              <span className="font-display font-bold text-lg tracking-tight text-[#0E1F17] block leading-none">
                GullyDrop
              </span>
              <span className="text-[11px] text-[#4A5D54] block mt-0.5">
                Corridor Delivery Network
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-7" aria-label="Main navigation">
            <NavLink to="/marketplace" className={navLinkClass}>
              Marketplace
            </NavLink>
            <NavLink to="/how-it-works" className={navLinkClass}>
              How It Works
            </NavLink>

            <div
              className="relative"
              onMouseEnter={() => setSolutionsOpen(true)}
              onMouseLeave={() => setSolutionsOpen(false)}
            >
              <button
                type="button"
                onClick={() => setSolutionsOpen((v) => !v)}
                className="flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-slate-950 py-2 cursor-pointer"
                aria-expanded={solutionsOpen}
              >
                <span>For Participants</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {solutionsOpen && (
                <div className="absolute left-0 top-full w-64 bg-white border border-[#E2E8E4] rounded-xl shadow-lg p-2 space-y-1 z-50">
                  <Link
                    to="/buyers"
                    onClick={() => setSolutionsOpen(false)}
                    className="block px-3 py-2 rounded-lg hover:bg-emerald-50 text-sm"
                  >
                    <div className="font-semibold text-[#0E1F17]">Neighborhood Buyers</div>
                    <div className="text-xs text-[#4A5D54]">Shop local stores with escrow protection</div>
                  </Link>
                  <Link
                    to="/sellers"
                    onClick={() => setSolutionsOpen(false)}
                    className="block px-3 py-2 rounded-lg hover:bg-emerald-50 text-sm"
                  >
                    <div className="font-semibold text-[#0E1F17]">Local Merchants</div>
                    <div className="text-xs text-[#4A5D54]">Keep full item pricing, zero fleet overhead</div>
                  </Link>
                  <Link
                    to="/commuters"
                    onClick={() => setSolutionsOpen(false)}
                    className="block px-3 py-2 rounded-lg hover:bg-emerald-50 text-sm"
                  >
                    <div className="font-semibold text-[#0E1F17]">Daily Commuters</div>
                    <div className="text-xs text-[#4A5D54]">Deliver packages along your regular route</div>
                  </Link>
                </div>
              )}
            </div>

            <NavLink to="/estimator" className={navLinkClass}>
              Fee Estimator
            </NavLink>
            <NavLink to="/coverage" className={navLinkClass}>
              Coverage
            </NavLink>
            <NavLink to="/trust-safety" className={navLinkClass}>
              Trust & Safety
            </NavLink>
            <NavLink to="/help" className={navLinkClass}>
              Help Centre
            </NavLink>
          </nav>

          {/* Action Buttons */}
          <div className="hidden lg:flex items-center gap-3">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors"
              >
                <span>Open Workspace</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-2 text-sm font-semibold text-slate-700 hover:text-slate-950 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-2 rounded-lg border border-[#E2E8E4] text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-[#E2E8E4] bg-white px-4 py-4 space-y-2">
            <div className="grid grid-cols-2 gap-2 pb-3 border-b border-[#E2E8E4]">
              <Link to="/marketplace" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg text-sm font-medium hover:bg-slate-50">Marketplace</Link>
              <Link to="/how-it-works" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg text-sm font-medium hover:bg-slate-50">How It Works</Link>
              <Link to="/estimator" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg text-sm font-medium hover:bg-slate-50">Fee Estimator</Link>
              <Link to="/buyers" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg text-sm font-medium hover:bg-slate-50">For Buyers</Link>
              <Link to="/sellers" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg text-sm font-medium hover:bg-slate-50">For Sellers</Link>
              <Link to="/commuters" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg text-sm font-medium hover:bg-slate-50">For Commuters</Link>
              <Link to="/coverage" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg text-sm font-medium hover:bg-slate-50">Coverage</Link>
              <Link to="/trust-safety" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg text-sm font-medium hover:bg-slate-50">Trust & Safety</Link>
              <Link to="/help" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg text-sm font-medium hover:bg-slate-50">Help Centre</Link>
            </div>
            <div className="flex items-center gap-3 pt-2">
              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2.5 px-4 rounded-lg bg-emerald-700 text-white text-sm font-semibold"
                >
                  Open Workspace
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 text-center py-2.5 px-4 rounded-lg border border-[#E2E8E4] text-sm font-semibold"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 text-center py-2.5 px-4 rounded-lg bg-emerald-700 text-white text-sm font-semibold"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Page Content */}
      <main className="flex-1">{children}</main>

      {/* Commercial Footer */}
      <footer className="bg-[#0E1F17] text-slate-300 border-t border-emerald-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-10 border-b border-emerald-900/60">
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white font-display font-bold text-sm flex items-center justify-center">
                  GD
                </div>
                <span className="font-display font-bold text-lg text-white">GullyDrop</span>
              </div>
              <p className="text-sm text-slate-400 max-w-sm leading-relaxed">
                Crowd-sourced hyperlocal delivery connecting neighborhood merchants, buyers, and everyday commuters traveling along existing urban corridors.
              </p>
              <div className="flex flex-wrap gap-3 text-xs text-emerald-300/90">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" /> Escrow-backed handoffs
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" /> PostGIS corridor matching
                </span>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-white uppercase tracking-wider mb-3">Platform</h3>
              <ul className="space-y-2 text-sm">
                <li><Link to="/how-it-works" className="hover:text-white transition-colors">How It Works</Link></li>
                <li><Link to="/estimator" className="hover:text-white transition-colors">Fee Estimator</Link></li>
                <li><Link to="/coverage" className="hover:text-white transition-colors">Delivery Coverage</Link></li>
                <li><Link to="/trust-safety" className="hover:text-white transition-colors">Trust & Safety</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-white uppercase tracking-wider mb-3">Participants</h3>
              <ul className="space-y-2 text-sm">
                <li><Link to="/buyers" className="hover:text-white transition-colors">For Buyers</Link></li>
                <li><Link to="/sellers" className="hover:text-white transition-colors">For Local Sellers</Link></li>
                <li><Link to="/commuters" className="hover:text-white transition-colors">For Commuters</Link></li>
                <li><Link to="/register" className="hover:text-white transition-colors">Partner Registration</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-white uppercase tracking-wider mb-3">Company & Support</h3>
              <ul className="space-y-2 text-sm">
                <li><Link to="/about" className="hover:text-white transition-colors">About GullyDrop</Link></li>
                <li><Link to="/help" className="hover:text-white transition-colors">Help Centre</Link></li>
                <li><Link to="/faq" className="hover:text-white transition-colors">FAQ</Link></li>
                <li><Link to="/contact" className="hover:text-white transition-colors">Contact Us</Link></li>
                <li><Link to="/privacy" className="hover:text-white transition-colors">Privacy Policy (Draft)</Link></li>
                <li><Link to="/terms" className="hover:text-white transition-colors">Terms of Service (Draft)</Link></li>
              </ul>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
            <div>
              © 2026 GullyDrop. Software Engineering Portfolio Platform (Spring Boot 3.4, PostGIS, Redis, React 19).
            </div>
            <div>
              Seeded locations, wallet balances, and route examples are illustrative demonstration data, not commercial claims.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
