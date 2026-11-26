import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export const Breadcrumbs: React.FC<{ items: BreadcrumbItem[] }> = ({ items }) => {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-[#4A5D54] mb-3">
      {items.map((item, idx) => (
        <React.Fragment key={`${item.label}-${idx}`}>
          {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
          {item.to ? (
            <Link to={item.to} className="hover:text-[#0E1F17] font-medium transition-colors">
              {item.label}
            </Link>
          ) : (
            <span className="font-semibold text-[#0E1F17]">{item.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
};
