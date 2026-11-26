import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, Compass, ServerCrash } from 'lucide-react';

export const NotFoundPage: React.FC = () => (
  <div className="min-h-screen bg-[#FAFBF9] flex items-center justify-center p-6">
    <div className="max-w-md w-full bg-white border border-[#E2E8E4] rounded-2xl p-8 text-center space-y-4">
      <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
        <Compass className="w-6 h-6" />
      </div>
      <div className="font-mono text-xs font-bold text-emerald-700">HTTP 404 — ROUTE NOT FOUND</div>
      <h1 className="font-display text-2xl font-bold text-[#0E1F17]">Off the Corridor</h1>
      <p className="text-sm text-[#4A5D54]">The page you requested does not exist on GullyDrop.</p>
      <div className="flex justify-center gap-3 pt-2">
        <Link to="/" className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold">Home</Link>
        <Link to="/marketplace" className="px-4 py-2 rounded-xl border border-[#E2E8E4] text-xs font-semibold text-[#0E1F17]">Marketplace</Link>
      </div>
    </div>
  </div>
);

export const ForbiddenPage: React.FC = () => (
  <div className="min-h-screen bg-[#FAFBF9] flex items-center justify-center p-6">
    <div className="max-w-md w-full bg-white border border-[#E2E8E4] rounded-2xl p-8 text-center space-y-4">
      <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto">
        <ShieldAlert className="w-6 h-6" />
      </div>
      <div className="font-mono text-xs font-bold text-amber-700">HTTP 403 — ACCESS RESTRICTED</div>
      <h1 className="font-display text-2xl font-bold text-[#0E1F17]">Permission Required</h1>
      <p className="text-sm text-[#4A5D54]">Your signed-in role cannot open this protected administration or participant area.</p>
      <Link to="/dashboard" className="inline-block px-4 py-2 rounded-xl bg-[#0E1F17] text-white text-xs font-semibold">
        Return to Workspace
      </Link>
    </div>
  </div>
);

export const ServerErrorPage: React.FC<{ onRetry?: () => void }> = ({ onRetry }) => (
  <div className="min-h-screen bg-[#FAFBF9] flex items-center justify-center p-6">
    <div className="max-w-md w-full bg-white border border-[#E2E8E4] rounded-2xl p-8 text-center space-y-4">
      <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
        <ServerCrash className="w-6 h-6" />
      </div>
      <div className="font-mono text-xs font-bold text-rose-700">UNEXPECTED APPLICATION ERROR</div>
      <h1 className="font-display text-2xl font-bold text-[#0E1F17]">Something Interrupted Rendering</h1>
      <p className="text-sm text-[#4A5D54]">A network timeout or component error interrupted this view. Reload or return safely to your workspace.</p>
      <div className="flex justify-center gap-3 pt-2">
        {onRetry && (
          <button type="button" onClick={onRetry} className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold cursor-pointer">
            Try Again
          </button>
        )}
        <Link to="/" className="px-4 py-2 rounded-xl border border-[#E2E8E4] text-xs font-semibold text-[#0E1F17]">
          Return Home
        </Link>
      </div>
    </div>
  </div>
);
