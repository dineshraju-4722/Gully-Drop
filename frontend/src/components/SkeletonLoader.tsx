import React from 'react';

export const CardGridSkeleton: React.FC<{ count?: number }> = ({ count = 6 }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5" aria-busy="true" aria-label="Loading content">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="bg-white border border-[#E2E8E4] rounded-2xl p-4 space-y-3 animate-pulse">
        <div className="h-36 rounded-xl bg-slate-100" />
        <div className="h-4 rounded bg-slate-100 w-3/4" />
        <div className="h-3 rounded bg-slate-100 w-1/2" />
      </div>
    ))}
  </div>
);

export const ListSkeleton: React.FC<{ rows?: number }> = ({ rows = 4 }) => (
  <div className="space-y-3" aria-busy="true" aria-label="Loading list">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="bg-white border border-[#E2E8E4] rounded-2xl p-5 flex items-center justify-between gap-4 animate-pulse">
        <div className="space-y-2 flex-1">
          <div className="h-4 bg-slate-100 rounded w-1/3" />
          <div className="h-3 bg-slate-100 rounded w-2/3" />
        </div>
        <div className="h-8 w-24 bg-slate-100 rounded-xl" />
      </div>
    ))}
  </div>
);
