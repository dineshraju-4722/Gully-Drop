import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../api/client';
import { ProductDto, WishlistItemDto } from '../../types';
import { useCart } from '../../context/CartContext';
import { MainLayout } from '../../layouts/MainLayout';
import { CatalogVisual } from '../../components/CatalogVisual';
import { Heart, Star, ShoppingCart, Trash2, ArrowLeft } from 'lucide-react';

export const WishlistPage: React.FC = () => {
  const { addToCart } = useCart();
  const [items, setItems] = useState<WishlistItemDto[]>([]);
  const [recent, setRecent] = useState<ProductDto[]>([]);
  const [favouritesOnly, setFavouritesOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const [wishRes, recentRes] = await Promise.all([
        apiClient.get<WishlistItemDto[]>('/api/wishlist'),
        apiClient.get<ProductDto[]>('/api/wishlist/recently-viewed'),
      ]);
      setItems(Array.isArray(wishRes.data) ? wishRes.data : []);
      setRecent(Array.isArray(recentRes.data) ? recentRes.data : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleToggleFav = async (productId: number) => {
    const res = await apiClient.patch<WishlistItemDto>(`/api/wishlist/${productId}/favourite`);
    setItems((prev) => prev.map((w) => (w.product.id === productId ? res.data : w)));
  };

  const handleRemove = async (productId: number) => {
    await apiClient.delete(`/api/wishlist/${productId}`);
    setItems((prev) => prev.filter((w) => w.product.id !== productId));
  };

  const handleMoveToCart = async (productId: number, title: string) => {
    try {
      await addToCart(productId, 1);
      setNotice(`Added "${title}" to your shopping cart.`);
      setTimeout(() => setNotice(null), 3000);
    } catch (err: any) {
      setNotice(err.response?.data?.message || 'Unable to move item to cart.');
    }
  };

  const visibleItems = favouritesOnly ? items.filter((w) => w.isFavourite) : items;

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link to="/marketplace" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A5D54] hover:text-[#0E1F17] mb-2">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Marketplace</span>
            </Link>
            <h1 className="font-display text-2xl font-bold text-[#0E1F17]">
              Saved Wishlist &amp; Favourites
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setFavouritesOnly((f) => !f)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
              favouritesOnly
                ? 'bg-amber-50 border-amber-300 text-amber-900'
                : 'bg-white border-[#E2E8E4] text-[#0E1F17]'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${favouritesOnly ? 'fill-amber-500 text-amber-500' : ''}`} />
            <span>{favouritesOnly ? 'Showing Favourites Only' : 'Filter Favourites'}</span>
          </button>
        </div>

        {notice && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900">
            {notice}
          </div>
        )}

        {loading ? (
          <div className="text-sm text-[#4A5D54]">Loading saved items...</div>
        ) : visibleItems.length === 0 ? (
          <div className="bg-white border border-[#E2E8E4] rounded-2xl p-10 text-center space-y-3">
            <Heart className="w-8 h-8 text-slate-300 mx-auto" />
            <div className="text-sm font-semibold text-[#0E1F17]">No items saved yet</div>
            <p className="text-xs text-[#4A5D54]">
              Browse neighborhood storefronts and tap the heart icon to save items for later.
            </p>
            <Link
              to="/marketplace"
              className="inline-block px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold"
            >
              Explore Marketplace
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleItems.map((entry) => (
              <div key={entry.id} className="bg-white border border-[#E2E8E4] rounded-2xl overflow-hidden flex flex-col justify-between">
                <Link to={`/products/${entry.product.id}`}>
                  <CatalogVisual
                    title={entry.product.title}
                    category={entry.product.category}
                    imageUrl={entry.product.imageUrl}
                    className="h-36 w-full"
                  />
                </Link>
                <div className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <Link to={`/products/${entry.product.id}`} className="font-display font-bold text-base text-[#0E1F17] hover:text-emerald-800">
                      {entry.product.title}
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleToggleFav(entry.product.id)}
                      aria-label="Toggle favourite"
                      className="p-1 text-amber-500 cursor-pointer"
                    >
                      <Star className={`w-4 h-4 ${entry.isFavourite ? 'fill-amber-500' : 'text-slate-300'}`} />
                    </button>
                  </div>
                  <div className="font-mono text-sm font-bold text-emerald-700 tabular-nums">
                    ₹{Number(entry.product.price).toFixed(2)}
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-[#E2E8E4]">
                    <button
                      type="button"
                      onClick={() => handleMoveToCart(entry.product.id, entry.product.title)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                      <span>Add to Cart</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(entry.product.id)}
                      aria-label="Remove from wishlist"
                      className="p-2 rounded-lg border border-[#E2E8E4] text-slate-500 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {recent.length > 0 && (
          <div className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0E1F17]">Recently Viewed Products</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {recent.map((p) => (
                <Link
                  key={p.id}
                  to={`/products/${p.id}`}
                  className="p-3.5 rounded-xl border border-[#E2E8E4] hover:border-emerald-600 bg-[#FAFBF9] space-y-1"
                >
                  <div className="text-sm font-bold text-[#0E1F17] line-clamp-1">{p.title}</div>
                  <div className="text-xs text-[#4A5D54]">{p.sellerName || 'Local Merchant'}</div>
                  <div className="font-mono text-xs font-bold text-emerald-700 tabular-nums">
                    ₹{Number(p.price).toFixed(2)}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
};
