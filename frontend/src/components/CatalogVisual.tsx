import React from 'react';
import { Package, Coffee, BookOpen, Wrench, Leaf, ShoppingBag } from 'lucide-react';

interface CatalogVisualProps {
  title: string;
  category: string;
  imageUrl?: string | null;
  className?: string;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8082';

export const resolveMediaUrl = (url?: string | null): string | null => {
  if (!url) return null;
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('/')) {
    return url.startsWith('/api/') ? `${API_BASE}${url}` : url;
  }
  return `${API_BASE}/api/media/files/${url}`;
};

export const CatalogVisual: React.FC<CatalogVisualProps> = ({
  title,
  category,
  imageUrl,
  className = 'h-40 w-full',
}) => {
  const [imgFailed, setImgFailed] = React.useState(false);
  const resolved = resolveMediaUrl(imageUrl);

  if (resolved && !imgFailed) {
    return (
      <img
        src={resolved}
        alt={title}
        onError={() => setImgFailed(true)}
        className={`object-cover bg-slate-100 ${className}`}
      />
    );
  }

  const normalized = category.toLowerCase();
  let Icon = Package;
  let accentBg = 'bg-emerald-50 text-emerald-700 border-emerald-200/70';

  if (normalized.includes('coffee') || normalized.includes('bakery') || normalized.includes('food')) {
    Icon = Coffee;
    accentBg = 'bg-amber-50 text-amber-800 border-amber-200/70';
  } else if (normalized.includes('book') || normalized.includes('stationery')) {
    Icon = BookOpen;
    accentBg = 'bg-slate-100 text-slate-700 border-slate-200';
  } else if (normalized.includes('hardware') || normalized.includes('electronic') || normalized.includes('tool')) {
    Icon = Wrench;
    accentBg = 'bg-teal-50 text-teal-800 border-teal-200/70';
  } else if (normalized.includes('grocery') || normalized.includes('organic') || normalized.includes('fresh')) {
    Icon = Leaf;
    accentBg = 'bg-emerald-50 text-emerald-800 border-emerald-200/70';
  } else {
    Icon = ShoppingBag;
  }

  return (
    <div
      className={`flex flex-col items-center justify-center border ${accentBg} select-none px-4 text-center ${className}`}
    >
      <Icon className="w-8 h-8 mb-1.5 opacity-85" />
      <span className="font-mono text-[10px] uppercase tracking-wider font-semibold opacity-75">
        {category}
      </span>
    </div>
  );
};
