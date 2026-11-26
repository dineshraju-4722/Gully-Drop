import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiClient } from '../../api/client';
import { PackageTier, ProductDto, WishlistItemDto } from '../../types';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../context/CartContext';
import { CatalogVisual } from '../../components/CatalogVisual';
import { MainLayout } from '../../layouts/MainLayout';
import { PublicLayout } from '../../layouts/PublicLayout';
import {
  Search,
  SlidersHorizontal,
  ShoppingCart,
  Heart,
  Star,
  MapPin,
  Store,
  Clock,
  Tag,
  Check,
  AlertCircle,
} from 'lucide-react';

interface CategoryRow {
  category: string;
  count: number;
}

interface AutocompleteItem {
  id: number;
  title: string;
  category: string;
  price: number;
}

export const MarketplacePage: React.FC = () => {
  const { category: routeCategory } = useParams<{ category?: string }>();
  const { user, token } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();

  const [products, setProducts] = useState<ProductDto[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<ProductDto[]>([]);
  const [wishlistIds, setWishlistIds] = useState<Set<number>>(new Set());

  const [query, setQuery] = useState('');
  const [autocomplete, setAutocomplete] = useState<AutocompleteItem[]>([]);
  const [showAutocomplete, setShowAutocomplete] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState(routeCategory ? decodeURIComponent(routeCategory) : 'ALL');
  const [packageTier, setPackageTier] = useState<PackageTier | ''>('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState('newest');

  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [addingProductId, setAddingProductId] = useState<number | null>(null);

  useEffect(() => {
    setSelectedCategory(routeCategory ? decodeURIComponent(routeCategory) : 'ALL');
  }, [routeCategory]);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string | boolean> = { sort };
      if (query.trim()) params.q = query.trim();
      if (selectedCategory && selectedCategory !== 'ALL') params.category = selectedCategory;
      if (packageTier) params.packageTier = packageTier;
      if (minPrice) params.minPrice = minPrice;
      if (maxPrice) params.maxPrice = maxPrice;
      if (minRating) params.minRating = minRating;
      if (inStockOnly) params.inStockOnly = true;

      const res = await apiClient.get<ProductDto[]>('/api/products/search', { params });
      setProducts(Array.isArray(res.data) ? res.data : []);
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [query, selectedCategory, packageTier, minPrice, maxPrice, minRating, inStockOnly, sort]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    apiClient
      .get<CategoryRow[]>('/api/products/categories')
      .then((res) => setCategories(Array.isArray(res.data) ? res.data : []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!token || !user) return;
    Promise.all([
      apiClient.get<WishlistItemDto[]>('/api/wishlist').catch(() => ({ data: [] })),
      apiClient.get<ProductDto[]>('/api/wishlist/recently-viewed').catch(() => ({ data: [] })),
    ]).then(([wishRes, recentRes]) => {
      const ids = new Set((wishRes.data || []).map((w) => w.product.id));
      setWishlistIds(ids);
      setRecentlyViewed(Array.isArray(recentRes.data) ? recentRes.data : []);
    });
  }, [token, user]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setAutocomplete([]);
      return;
    }
    const timer = setTimeout(() => {
      apiClient
        .get<AutocompleteItem[]>('/api/products/autocomplete', { params: { q: trimmed } })
        .then((res) => setAutocomplete(Array.isArray(res.data) ? res.data : []))
        .catch(() => setAutocomplete([]));
    }, 220);
    return () => clearTimeout(timer);
  }, [query]);

  const handleAddToCart = async (product: ProductDto) => {
    if (!token || !user) {
      navigate('/login');
      return;
    }
    try {
      setAddingProductId(product.id);
      await addToCart(product.id, 1);
      setFeedback({ type: 'success', text: `Added "${product.title}" to cart.` });
      setTimeout(() => setFeedback(null), 3000);
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Unable to add item to cart.' });
    } finally {
      setAddingProductId(null);
    }
  };

  const handleToggleWishlist = async (product: ProductDto) => {
    if (!token || !user) {
      navigate('/login');
      return;
    }
    const saved = wishlistIds.has(product.id);
    try {
      if (saved) {
        await apiClient.delete(`/api/wishlist/${product.id}`);
        setWishlistIds((prev) => {
          const next = new Set(prev);
          next.delete(product.id);
          return next;
        });
      } else {
        await apiClient.post(`/api/wishlist/${product.id}`);
        setWishlistIds((prev) => new Set(prev).add(product.id));
      }
    } catch {
      // Ignore transient error
    }
  };

  const handleClearFilters = () => {
    setQuery('');
    setSelectedCategory('ALL');
    setPackageTier('');
    setMinPrice('');
    setMaxPrice('');
    setMinRating('');
    setInStockOnly(false);
    setSort('newest');
    if (routeCategory) {
      navigate('/marketplace');
    }
  };

  const content = (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header & Quick Links */}
      <div className="bg-white border border-[#E2E8E4] rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
            Hyperlocal Catalog Discovery
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0E1F17] mt-1">
            {selectedCategory !== 'ALL' ? `${selectedCategory} Marketplace` : 'Neighborhood Storefronts & Inventory'}
          </h1>
          <p className="text-sm text-[#4A5D54] mt-1">
            Filter items by storefront category, commute carrier capacity, price, and verified buyer ratings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {user && (
            <>
              <Link
                to="/wishlist"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2E8E4] bg-[#FAFBF9] hover:bg-white text-xs font-semibold text-[#0E1F17]"
              >
                <Heart className="w-3.5 h-3.5 text-rose-600" />
                <span>Wishlist</span>
              </Link>
              <Link
                to="/addresses"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2E8E4] bg-[#FAFBF9] hover:bg-white text-xs font-semibold text-[#0E1F17]"
              >
                <MapPin className="w-3.5 h-3.5 text-emerald-700" />
                <span>Saved Addresses</span>
              </Link>
              <Link
                to="/cart"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>Open Cart</span>
              </Link>
            </>
          )}
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border flex items-center gap-2.5 text-sm font-medium ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.type === 'success' ? <Check className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Search + Sort Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
        <div className="lg:col-span-8 relative">
          <Search className="w-4 h-4 text-[#4A5D54] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onFocus={() => setShowAutocomplete(true)}
            onBlur={() => setTimeout(() => setShowAutocomplete(false), 180)}
            onChange={(e) => {
              setQuery(e.target.value);
              setShowAutocomplete(true);
            }}
            placeholder="Search coffee, books, sourdough, hardware stores, neighborhoods..."
            aria-label="Search marketplace products"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E2E8E4] bg-white focus:border-emerald-600 focus:outline-none text-sm"
          />
          {showAutocomplete && autocomplete.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-[#E2E8E4] rounded-xl shadow-lg z-30 divide-y divide-[#E2E8E4]/70">
              {autocomplete.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onMouseDown={() => navigate(`/products/${item.id}`)}
                  className="w-full px-4 py-2.5 text-left hover:bg-emerald-50/60 flex items-center justify-between text-sm cursor-pointer"
                >
                  <div>
                    <div className="font-semibold text-[#0E1F17]">{item.title}</div>
                    <div className="text-xs text-[#4A5D54]">{item.category}</div>
                  </div>
                  <span className="font-mono text-xs font-bold text-emerald-700 tabular-nums">
                    ₹{Number(item.price).toFixed(2)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 flex items-center gap-2">
          <label htmlFor="sort-select" className="text-xs font-semibold text-[#4A5D54] shrink-0">
            Sort:
          </label>
          <select
            id="sort-select"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-[#E2E8E4] bg-white text-sm text-[#0E1F17] focus:border-emerald-600 focus:outline-none"
          >
            <option value="newest">Newest Arrivals</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating_desc">Highest Rated</option>
          </select>
        </div>
      </div>

      {/* Category Chips */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setSelectedCategory('ALL');
            if (routeCategory) navigate('/marketplace');
          }}
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
            selectedCategory === 'ALL'
              ? 'bg-emerald-700 border-emerald-700 text-white'
              : 'bg-white border-[#E2E8E4] text-[#4A5D54] hover:text-[#0E1F17]'
          }`}
        >
          All Categories
        </button>
        {categories.map((cat) => (
          <Link
            key={cat.category}
            to={`/categories/${encodeURIComponent(cat.category)}`}
            onClick={() => setSelectedCategory(cat.category)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
              selectedCategory.toLowerCase() === cat.category.toLowerCase()
                ? 'bg-emerald-700 border-emerald-700 text-white'
                : 'bg-white border-[#E2E8E4] text-[#4A5D54] hover:text-[#0E1F17]'
            }`}
          >
            {cat.category} ({cat.count})
          </Link>
        ))}
      </div>

      {/* Sidebar Filters + Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-3 bg-white border border-[#E2E8E4] rounded-2xl p-5 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-sm font-bold text-[#0E1F17]">
              <SlidersHorizontal className="w-4 h-4 text-emerald-700" />
              <span>Filters</span>
            </div>
            <button
              type="button"
              onClick={handleClearFilters}
              className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
            >
              Reset
            </button>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#4A5D54]">Commuter Capacity Tier</label>
            <select
              value={packageTier}
              onChange={(e) => setPackageTier(e.target.value as PackageTier | '')}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-xs bg-[#FAFBF9]"
            >
              <option value="">All Capacities</option>
              <option value="BACKPACK">Backpack (+₹0)</option>
              <option value="TWO_WHEELER_FOOTBOARD">Two-Wheeler Footboard (+₹15)</option>
              <option value="CAR_TRUNK">Car Trunk (+₹35)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#4A5D54]">Price Range (₹)</label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min="0"
                placeholder="Min"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-[#E2E8E4] text-xs bg-[#FAFBF9]"
              />
              <input
                type="number"
                min="0"
                placeholder="Max"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-[#E2E8E4] text-xs bg-[#FAFBF9]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#4A5D54]">Minimum Rating</label>
            <select
              value={minRating}
              onChange={(e) => setMinRating(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-xs bg-[#FAFBF9]"
            >
              <option value="">Any Rating</option>
              <option value="4">4.0 ★ &amp; above</option>
              <option value="3">3.0 ★ &amp; above</option>
            </select>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-[#0E1F17] cursor-pointer">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="rounded border-slate-300 text-emerald-700"
            />
            <span>In-stock inventory only</span>
          </label>
        </aside>

        <section className="lg:col-span-9 space-y-6">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="bg-white border border-[#E2E8E4] rounded-2xl p-4 h-72 animate-pulse space-y-3">
                  <div className="h-36 bg-slate-100 rounded-xl" />
                  <div className="h-4 bg-slate-100 rounded w-3/4" />
                  <div className="h-3 bg-slate-100 rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white border border-[#E2E8E4] rounded-2xl p-10 text-center space-y-3">
              <p className="text-sm font-semibold text-[#0E1F17]">No matching products found</p>
              <p className="text-xs text-[#4A5D54]">
                Try broadening your price limits, clearing search keywords, or selecting another category.
              </p>
              <button
                type="button"
                onClick={handleClearFilters}
                className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
              >
                Show All Available Items
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {products.map((product) => {
                const inWishlist = wishlistIds.has(product.id);
                const stock = product.stockQuantity ?? 25;
                return (
                  <article
                    key={product.id}
                    className="bg-white border border-[#E2E8E4] rounded-2xl overflow-hidden flex flex-col justify-between hover:border-emerald-500/60 transition-colors"
                  >
                    <div>
                      <div className="relative">
                        <Link to={`/products/${product.id}`}>
                          <CatalogVisual
                            title={product.title}
                            category={product.category}
                            imageUrl={product.imageUrl}
                            className="h-40 w-full"
                          />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleToggleWishlist(product)}
                          aria-label={inWishlist ? 'Remove from wishlist' : 'Save to wishlist'}
                          className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center border shadow-xs transition-colors cursor-pointer ${
                            inWishlist
                              ? 'bg-rose-50 border-rose-200 text-rose-600'
                              : 'bg-white/95 border-[#E2E8E4] text-slate-500 hover:text-rose-600'
                          }`}
                        >
                          <Heart className={`w-4 h-4 ${inWishlist ? 'fill-rose-600' : ''}`} />
                        </button>
                      </div>

                      <div className="p-4 space-y-2.5">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#4A5D54]">
                          <span className="inline-flex items-center gap-1">
                            <Tag className="w-3 h-3 text-emerald-700" />
                            {product.category}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                            <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                            {Number(product.averageRating ?? 0).toFixed(1)} ({product.reviewCount ?? 0})
                          </span>
                        </div>

                        <Link
                          to={`/products/${product.id}`}
                          className="block font-display font-bold text-base text-[#0E1F17] hover:text-emerald-800 line-clamp-1"
                        >
                          {product.title}
                        </Link>

                        <Link
                          to={`/stores/${product.sellerId}`}
                          className="inline-flex items-center gap-1.5 text-xs text-emerald-800 hover:underline"
                        >
                          <Store className="w-3.5 h-3.5" />
                          <span>{product.sellerName || `Merchant #${product.sellerId}`}</span>
                        </Link>

                        <div className="flex items-center gap-3 text-[11px] text-[#4A5D54]">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            <span className="line-clamp-1">{product.pickupAddress}</span>
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-[#4A5D54]">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" /> Max {product.maxTransitMinutes}m
                          </span>
                          <span className="font-mono">
                            {stock > 0 ? `${stock} in stock` : 'Out of stock'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="px-4 pb-4 pt-3 border-t border-[#E2E8E4]/70 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-mono text-lg font-bold text-[#0E1F17] tabular-nums">
                          ₹{Number(product.price).toFixed(2)}
                        </div>
                        <div className="font-mono text-[10px] text-[#4A5D54]">
                          {product.packageTier}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!product.isAvailable || stock <= 0 || addingProductId === product.id}
                        onClick={() => handleAddToCart(product)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-500 text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        <span>{addingProductId === product.id ? 'Adding...' : 'Add to Cart'}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Recently Viewed Strip */}
          {recentlyViewed.length > 0 && (
            <div className="bg-white border border-[#E2E8E4] rounded-2xl p-5 space-y-3">
              <h2 className="font-display text-base font-bold text-[#0E1F17]">
                Recently Viewed Products
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {recentlyViewed.slice(0, 4).map((rv) => (
                  <Link
                    key={rv.id}
                    to={`/products/${rv.id}`}
                    className="p-3 rounded-xl border border-[#E2E8E4] hover:border-emerald-600 bg-[#FAFBF9] space-y-1 transition-colors"
                  >
                    <div className="text-xs font-bold text-[#0E1F17] line-clamp-1">{rv.title}</div>
                    <div className="text-[11px] text-[#4A5D54]">{rv.category}</div>
                    <div className="font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                      ₹{Number(rv.price).toFixed(2)}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );

  return user && token ? <MainLayout>{content}</MainLayout> : <PublicLayout>{content}</PublicLayout>;
};
