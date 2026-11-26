import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiClient } from '../../api/client';
import { ProductDto, ReviewDto } from '../../types';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../context/CartContext';
import { CatalogVisual, resolveMediaUrl } from '../../components/CatalogVisual';
import { DeliveryMap } from '../../components/DeliveryMap';
import { MainLayout } from '../../layouts/MainLayout';
import { PublicLayout } from '../../layouts/PublicLayout';
import {
  ArrowLeft,
  Store,
  Star,
  ShoppingCart,
  Heart,
  MapPin,
  Clock,
  ShieldCheck,
  Check,
  AlertCircle,
} from 'lucide-react';

export const ProductDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const { addToCart } = useCart();

  const [product, setProduct] = useState<ProductDto | null>(null);
  const [reviews, setReviews] = useState<ReviewDto[]>([]);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [inWishlist, setInWishlist] = useState(false);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Promise.all([
      apiClient.get<ProductDto>(`/api/products/${id}`),
      apiClient.get<ReviewDto[]>(`/api/reviews/product/${id}`).catch(() => ({ data: [] })),
    ])
      .then(([prodRes, revRes]) => {
        const prod = prodRes.data;
        setProduct(prod);
        setReviews(Array.isArray(revRes.data) ? revRes.data : []);
        const firstImg = (prod.galleryUrls && prod.galleryUrls[0]) || prod.imageUrl || null;
        setSelectedImage(firstImg);

        if (token && user) {
          apiClient.post(`/api/wishlist/recently-viewed/${prod.id}`).catch(() => {});
          apiClient
            .get<any[]>('/api/wishlist')
            .then((wRes) => {
              const found = (wRes.data || []).some((w: any) => w.product?.id === prod.id);
              setInWishlist(found);
            })
            .catch(() => {});
        }
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [id, token, user]);

  const handleAddToCart = async () => {
    if (!product) return;
    if (!token || !user) {
      navigate('/login');
      return;
    }
    try {
      setAdding(true);
      await addToCart(product.id, quantity);
      setFeedback({ type: 'success', text: `Added ${quantity} × "${product.title}" to cart.` });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Unable to add to cart.' });
    } finally {
      setAdding(false);
    }
  };

  const handleToggleWishlist = async () => {
    if (!product) return;
    if (!token || !user) {
      navigate('/login');
      return;
    }
    try {
      if (inWishlist) {
        await apiClient.delete(`/api/wishlist/${product.id}`);
        setInWishlist(false);
      } else {
        await apiClient.post(`/api/wishlist/${product.id}`);
        setInWishlist(true);
      }
    } catch {
      // Ignore
    }
  };

  const body = loading ? (
    <div className="max-w-6xl mx-auto px-4 py-12 text-sm text-[#4A5D54]">Loading product details...</div>
  ) : !product ? (
    <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
      <h1 className="font-display text-2xl font-bold text-[#0E1F17]">Product not found</h1>
      <Link to="/marketplace" className="text-sm font-semibold text-emerald-700 hover:underline">
        Return to Marketplace
      </Link>
    </div>
  ) : (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      <Link
        to="/marketplace"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A5D54] hover:text-[#0E1F17]"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Marketplace</span>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Image Gallery */}
        <div className="lg:col-span-6 space-y-3">
          <div className="bg-white border border-[#E2E8E4] rounded-2xl overflow-hidden">
            <CatalogVisual
              title={product.title}
              category={product.category}
              imageUrl={selectedImage}
              className="h-80 sm:h-96 w-full"
            />
          </div>
          {product.galleryUrls && product.galleryUrls.length > 1 && (
            <div className="flex flex-wrap gap-2.5">
              {product.galleryUrls.map((url) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setSelectedImage(url)}
                  className={`w-16 h-16 rounded-xl overflow-hidden border-2 cursor-pointer ${
                    selectedImage === url ? 'border-emerald-700' : 'border-[#E2E8E4]'
                  }`}
                >
                  <img src={resolveMediaUrl(url) || ''} alt={product.title} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Purchase Panel */}
        <div className="lg:col-span-6 bg-white border border-[#E2E8E4] rounded-2xl p-6 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
              {product.category}
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#0E1F17]">
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              {Number(product.averageRating ?? 0).toFixed(1)} ({product.reviewCount ?? 0} reviews)
            </span>
          </div>

          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0E1F17]">{product.title}</h1>
            <Link
              to={`/stores/${product.sellerId}`}
              className="inline-flex items-center gap-1.5 mt-2 text-sm font-semibold text-emerald-700 hover:underline"
            >
              <Store className="w-4 h-4" />
              <span>Sold by {product.sellerName || `Merchant #${product.sellerId}`}</span>
            </Link>
          </div>

          <div className="font-mono text-3xl font-bold text-[#0E1F17] tabular-nums">
            ₹{Number(product.price).toFixed(2)}
          </div>

          <p className="text-sm text-[#4A5D54] leading-relaxed">
            {product.description || 'Neighborhood storefront item eligible for commuter corridor pickup and escrow-backed delivery.'}
          </p>

          <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-[#FAFBF9] border border-[#E2E8E4] text-xs">
            <div>
              <div className="text-[#4A5D54]">Stock Availability</div>
              <div className="font-semibold text-[#0E1F17] mt-0.5">
                {product.isAvailable && (product.stockQuantity ?? 25) > 0
                  ? `${product.stockQuantity ?? 25} unit(s) available`
                  : 'Currently Out of Stock'}
              </div>
            </div>
            <div>
              <div className="text-[#4A5D54]">Carrier Requirement</div>
              <div className="font-mono font-semibold text-[#0E1F17] mt-0.5">{product.packageTier}</div>
            </div>
            <div className="col-span-2 flex items-center gap-1.5 text-[#4A5D54] pt-2 border-t border-[#E2E8E4]">
              <Clock className="w-3.5 h-3.5 text-emerald-700" />
              <span>Recommended transit window: within {product.maxTransitMinutes} minutes</span>
            </div>
          </div>

          {feedback && (
            <div
              className={`p-3 rounded-xl border flex items-center gap-2 text-xs font-semibold ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {feedback.type === 'success' ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
              <span>{feedback.text}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <div className="flex items-center border border-[#E2E8E4] rounded-xl overflow-hidden bg-[#FAFBF9]">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-3 py-2 text-sm font-bold hover:bg-white cursor-pointer"
              >
                -
              </button>
              <span className="px-3 py-2 font-mono text-sm font-semibold tabular-nums">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(product.stockQuantity ?? 25, q + 1))}
                className="px-3 py-2 text-sm font-bold hover:bg-white cursor-pointer"
              >
                +
              </button>
            </div>

            <button
              type="button"
              disabled={adding || !product.isAvailable || (product.stockQuantity ?? 25) <= 0}
              onClick={handleAddToCart}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-500 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>{adding ? 'Adding...' : 'Add to Cart'}</span>
            </button>

            <button
              type="button"
              onClick={handleToggleWishlist}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                inWishlist
                  ? 'bg-rose-50 border-rose-200 text-rose-700'
                  : 'bg-white border-[#E2E8E4] text-[#0E1F17] hover:bg-slate-50'
              }`}
            >
              <Heart className={`w-4 h-4 ${inWishlist ? 'fill-rose-600 text-rose-600' : ''}`} />
              <span>{inWishlist ? 'Saved' : 'Wishlist'}</span>
            </button>
          </div>

          <div className="flex items-start gap-2.5 text-xs text-[#4A5D54] pt-2 border-t border-[#E2E8E4]">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <span>
              Backed by GullyDrop Escrow: funds settle to merchant &amp; commuter wallets only upon 6-digit doorstep OTP verification.
            </span>
          </div>
        </div>
      </div>

      {/* Store Pickup Pin + Verified Reviews */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 bg-white border border-[#E2E8E4] rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0E1F17]">
            <MapPin className="w-4 h-4 text-emerald-700" />
            <span>Storefront Pickup Origin</span>
          </div>
          <p className="text-xs text-[#4A5D54]">{product.pickupAddress}</p>
          <DeliveryMap
            pickup={{ lat: product.pickupLatitude, lng: product.pickupLongitude, label: product.sellerName || 'Storefront' }}
            height="240px"
          />
        </div>

        <div className="lg:col-span-7 bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#0E1F17]">
            Verified Buyer Reviews ({reviews.length})
          </h2>
          {reviews.length === 0 ? (
            <p className="text-sm text-[#4A5D54]">
              No buyer reviews recorded for this product yet. Delivered order buyers can submit star ratings from Order History.
            </p>
          ) : (
            <div className="space-y-4 divide-y divide-[#E2E8E4]/70">
              {reviews.map((rev) => (
                <div key={rev.id} className="pt-3 first:pt-0 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#0E1F17]">{rev.reviewerName}</span>
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-amber-600">
                      <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" /> {rev.rating}/5
                    </span>
                  </div>
                  {rev.comment && <p className="text-sm text-[#4A5D54]">{rev.comment}</p>}
                  <div className="text-[11px] text-slate-400">
                    Order #{rev.orderId} • {new Date(rev.createdAt).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return user && token ? <MainLayout>{body}</MainLayout> : <PublicLayout>{body}</PublicLayout>;
};
