import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../api/client';
import { OrderDto, ProductDto, WishlistItemDto } from '../types';
import { useAuth } from '../hooks/useAuth';
import { useWallet } from '../context/WalletContext';
import { useCart } from '../context/CartContext';
import { CatalogVisual } from '../components/CatalogVisual';
import {
  ShoppingBag,
  ShoppingCart,
  Heart,
  MapPin,
  Package,
  Star,
  ArrowRight,
  Search,
  KeyRound,
  Wallet,
  ShieldCheck,
  Store,
  Check,
} from 'lucide-react';

export const BuyerDashboard: React.FC = () => {
  const { user } = useAuth();
  const { wallet } = useWallet();
  const { itemCount, addToCart } = useCart();

  const [products, setProducts] = useState<ProductDto[]>([]);
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [query, setQuery] = useState('');
  const [revealedOtp, setRevealedOtp] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const loadWorkspace = async () => {
    setLoading(true);
    try {
      const [prodRes, ordRes, wishRes] = await Promise.all([
        apiClient.get<ProductDto[]>('/api/products/search', {
          params: query.trim() ? { q: query.trim(), sort: 'newest' } : { sort: 'newest' },
        }),
        apiClient.get<OrderDto[]>('/api/orders/buyer'),
        apiClient.get<WishlistItemDto[]>('/api/wishlist').catch(() => ({ data: [] })),
      ]);
      setProducts(Array.isArray(prodRes.data) ? prodRes.data : []);
      const sortedOrders = (Array.isArray(ordRes.data) ? ordRes.data : []).sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      setOrders(sortedOrders);
      setWishlistCount(Array.isArray(wishRes.data) ? wishRes.data.length : 0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspace();
  }, [query]);

  const handleAddToCart = async (product: ProductDto) => {
    try {
      await addToCart(product.id, 1);
      setToast(`Added "${product.title}" to cart.`);
      setTimeout(() => setToast(null), 2800);
    } catch (err: any) {
      setToast(err.response?.data?.message || 'Unable to add item.');
    }
  };

  const handleRevealOtp = async (orderId: number) => {
    try {
      const res = await apiClient.get<{ otp: string }>(`/api/deliveries/${orderId}/delivery-otp`);
      setRevealedOtp((prev) => ({ ...prev, [orderId]: res.data.otp }));
    } catch {
      // Ignore if unavailable
    }
  };

  const activeOrders = orders.filter((o) =>
    ['CREATED', 'MATCHED', 'PICKED_UP', 'IN_TRANSIT'].includes(o.status)
  );

  return (
    <div className="space-y-6">
      {/* Commercial Buyer Overview Header */}
      <div className="bg-white border border-[#E2E8E4] rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
            Buyer Workspace
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0E1F17]">
            Welcome back, {user?.fullName.split(' ')[0]}
          </h1>
          <p className="text-sm text-[#4A5D54]">
            Browse local stores, manage saved addresses, bundle multi-seller carts, and track active commuter deliveries.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/marketplace"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Full Marketplace</span>
          </Link>
          <Link
            to="/cart"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E2E8E4] bg-[#FAFBF9] hover:bg-white text-xs font-semibold text-[#0E1F17]"
          >
            <ShoppingCart className="w-4 h-4 text-emerald-700" />
            <span>Cart ({itemCount})</span>
          </Link>
          <Link
            to="/wishlist"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E2E8E4] bg-[#FAFBF9] hover:bg-white text-xs font-semibold text-[#0E1F17]"
          >
            <Heart className="w-4 h-4 text-rose-600" />
            <span>Wishlist ({wishlistCount})</span>
          </Link>
          <Link
            to="/addresses"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E2E8E4] bg-[#FAFBF9] hover:bg-white text-xs font-semibold text-[#0E1F17]"
          >
            <MapPin className="w-4 h-4 text-emerald-700" />
            <span>Addresses</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2E8E4] rounded-2xl p-4 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-[#4A5D54]">
            <Wallet className="w-3.5 h-3.5 text-emerald-700" />
            <span>Available Balance</span>
          </div>
          <div className="font-mono text-xl font-bold text-[#0E1F17] tabular-nums">
            ₹{Number(wallet?.availableBalance ?? 0).toFixed(2)}
          </div>
        </div>
        <div className="bg-white border border-[#E2E8E4] rounded-2xl p-4 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-[#4A5D54]">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
            <span>Locked in Escrow</span>
          </div>
          <div className="font-mono text-xl font-bold text-[#0E1F17] tabular-nums">
            ₹{Number(wallet?.lockedEscrowBalance ?? 0).toFixed(2)}
          </div>
        </div>
        <div className="bg-white border border-[#E2E8E4] rounded-2xl p-4 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-[#4A5D54]">
            <Package className="w-3.5 h-3.5 text-emerald-700" />
            <span>Active Deliveries</span>
          </div>
          <div className="font-mono text-xl font-bold text-[#0E1F17] tabular-nums">
            {activeOrders.length}
          </div>
        </div>
        <div className="bg-white border border-[#E2E8E4] rounded-2xl p-4 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-[#4A5D54]">
            <ShoppingCart className="w-3.5 h-3.5 text-emerald-700" />
            <span>Cart Units Ready</span>
          </div>
          <div className="font-mono text-xl font-bold text-[#0E1F17] tabular-nums">
            {itemCount}
          </div>
        </div>
      </div>

      {toast && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900 flex items-center gap-2">
          <Check className="w-4 h-4" />
          <span>{toast}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Marketplace Discovery Feed */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-[#0E1F17]">
              Featured Neighborhood Inventory
            </h2>
            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 text-[#4A5D54] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter local items..."
                className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-[#E2E8E4] bg-white text-xs focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          {loading ? (
            <div className="text-sm text-[#4A5D54]">Loading local items...</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {products.slice(0, 6).map((prod) => (
                <div key={prod.id} className="bg-white border border-[#E2E8E4] rounded-2xl overflow-hidden flex flex-col justify-between">
                  <Link to={`/products/${prod.id}`}>
                    <CatalogVisual
                      title={prod.title}
                      category={prod.category}
                      imageUrl={prod.imageUrl}
                      className="h-32 w-full"
                    />
                  </Link>
                  <div className="p-4 space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-[#4A5D54]">
                      <span>{prod.category}</span>
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                        {Number(prod.averageRating ?? 0).toFixed(1)}
                      </span>
                    </div>
                    <Link to={`/products/${prod.id}`} className="font-display font-bold text-sm text-[#0E1F17] hover:text-emerald-800 block line-clamp-1">
                      {prod.title}
                    </Link>
                    <Link to={`/stores/${prod.sellerId}`} className="inline-flex items-center gap-1 text-xs text-emerald-700 hover:underline">
                      <Store className="w-3 h-3" />
                      <span>{prod.sellerName}</span>
                    </Link>
                    <div className="pt-2 border-t border-[#E2E8E4]/70 flex items-center justify-between">
                      <span className="font-mono font-bold text-base text-[#0E1F17] tabular-nums">
                        ₹{Number(prod.price).toFixed(2)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAddToCart(prod)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <Link
            to="/marketplace"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline"
          >
            <span>Explore all filters, categories &amp; stores</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Active & Recent Orders Column */}
        <aside className="lg:col-span-4 bg-white border border-[#E2E8E4] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#0E1F17]">Recent Orders</h2>
            <Link to="/orders" className="text-xs font-semibold text-emerald-700 hover:underline">
              View All
            </Link>
          </div>

          {orders.length === 0 ? (
            <p className="text-xs text-[#4A5D54]">No orders placed yet. Add items from the feed to start.</p>
          ) : (
            <div className="space-y-3">
              {orders.slice(0, 5).map((ord) => (
                <div key={ord.id} className="p-3.5 rounded-xl bg-[#FAFBF9] border border-[#E2E8E4] space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-[#0E1F17]">#{ord.id}</span>
                    <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800">
                      {ord.status}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-[#0E1F17] line-clamp-1">{ord.productTitle}</div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {['CREATED', 'MATCHED', 'PICKED_UP', 'IN_TRANSIT'].includes(ord.status) && (
                      <button
                        type="button"
                        onClick={() => handleRevealOtp(ord.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline cursor-pointer"
                      >
                        <KeyRound className="w-3 h-3" />
                        <span>{revealedOtp[ord.id] ? `OTP: ${revealedOtp[ord.id]}` : 'Show 6-Digit OTP'}</span>
                      </button>
                    )}
                    {['MATCHED', 'PICKED_UP', 'IN_TRANSIT'].includes(ord.status) && (
                      <Link
                        to={`/tracking/${ord.id}`}
                        className="text-[11px] font-semibold text-[#0E1F17] hover:underline"
                      >
                        Track Map
                      </Link>
                    )}
                    <Link
                      to={`/orders/${ord.id}`}
                      className="ml-auto text-[11px] font-semibold text-emerald-700 hover:underline"
                    >
                      Details →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
