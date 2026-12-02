import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiClient } from '../../api/client';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../context/CartContext';
import { CatalogVisual, resolveMediaUrl } from '../../components/CatalogVisual';
import { DeliveryMap } from '../../components/DeliveryMap';
import { MainLayout } from '../../layouts/MainLayout';
import { PublicLayout } from '../../layouts/PublicLayout';
import { ArrowLeft, Store, Star, ShoppingCart, Heart, MapPin, Clock, ShieldCheck, Check, AlertCircle, ChevronLeft, ChevronRight, Expand, X, MessageSquarePlus, } from 'lucide-react';
export const ProductDetailsPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user, token } = useAuth();
    const { addToCart } = useCart();
    const [product, setProduct] = useState(null);
    const [reviews, setReviews] = useState([]);
    const [eligibleOrders, setEligibleOrders] = useState([]);
    const [selectedOrderId, setSelectedOrderId] = useState('');
    const [ratingInput, setRatingInput] = useState(5);
    const [commentInput, setCommentInput] = useState('');
    const [submittingReview, setSubmittingReview] = useState(false);
    const [reviewFeedback, setReviewFeedback] = useState(null);
    const [starFilter, setStarFilter] = useState(null);
    const [selectedImage, setSelectedImage] = useState(null);
    const [lightboxOpen, setLightboxOpen] = useState(false);
    const [quantity, setQuantity] = useState(1);
    const [inWishlist, setInWishlist] = useState(false);
    const [loading, setLoading] = useState(true);
    const [adding, setAdding] = useState(false);
    const [feedback, setFeedback] = useState(null);

    const loadProductAndReviews = useCallback(async () => {
        if (!id)
            return;
        setLoading(true);
        try {
            const [prodRes, revRes] = await Promise.all([
                apiClient.get(`/api/products/${id}`),
                apiClient.get(`/api/reviews/product/${id}`).catch(() => ({ data: [] })),
            ]);
            const prod = prodRes.data;
            setProduct(prod);
            setReviews(Array.isArray(revRes.data) ? revRes.data : []);
            const firstImg = (prod.galleryUrls && prod.galleryUrls[0]) || prod.imageUrl || null;
            setSelectedImage(firstImg);

            if (token && user) {
                apiClient.post(`/api/wishlist/recently-viewed/${prod.id}`).catch(() => { });
                apiClient
                    .get('/api/wishlist')
                    .then((wRes) => {
                    const found = (wRes.data || []).some((w) => w.product?.id === prod.id);
                    setInWishlist(found);
                })
                    .catch(() => { });
                apiClient
                    .get(`/api/reviews/eligible-orders/${prod.id}`)
                    .then((eligRes) => {
                    const list = Array.isArray(eligRes.data) ? eligRes.data : [];
                    setEligibleOrders(list);
                    if (list.length > 0) {
                        setSelectedOrderId(String(list[0].id));
                    }
                    else {
                        setSelectedOrderId('');
                    }
                })
                    .catch(() => setEligibleOrders([]));
            }
            else {
                setEligibleOrders([]);
            }
        }
        catch {
            setProduct(null);
        }
        finally {
            setLoading(false);
        }
    }, [id, token, user]);

    useEffect(() => {
        loadProductAndReviews();
    }, [loadProductAndReviews]);

    const gallery = useMemo(() => {
        if (!product)
            return [];
        return Array.from(new Set([
            ...(product.imageUrl ? [product.imageUrl] : []),
            ...(Array.isArray(product.galleryUrls) ? product.galleryUrls : []),
        ].filter(Boolean)));
    }, [product]);

    const activeGalleryIndex = useMemo(() => {
        if (gallery.length === 0)
            return -1;
        const idx = gallery.indexOf(selectedImage);
        return idx >= 0 ? idx : 0;
    }, [gallery, selectedImage]);

    const ratingSummary = useMemo(() => {
        const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
        reviews.forEach((r) => {
            const k = Math.min(5, Math.max(1, Math.round(Number(r.rating) || 0)));
            counts[k] = (counts[k] || 0) + 1;
        });
        const total = reviews.length;
        const avg = product?.averageRating != null && Number(product.averageRating) > 0
            ? Number(product.averageRating)
            : total > 0
                ? reviews.reduce((acc, r) => acc + Number(r.rating || 0), 0) / total
                : 0;
        return { counts, total, avg };
    }, [reviews, product]);

    const filteredReviews = useMemo(() => {
        if (!starFilter)
            return reviews;
        return reviews.filter((r) => Math.round(Number(r.rating) || 0) === starFilter);
    }, [reviews, starFilter]);

    const handleStepImage = (delta) => {
        if (gallery.length <= 1)
            return;
        const nextIdx = (activeGalleryIndex + delta + gallery.length) % gallery.length;
        setSelectedImage(gallery[nextIdx]);
    };

    const handleSubmitProductReview = async (e) => {
        e.preventDefault();
        if (!selectedOrderId)
            return;
        setSubmittingReview(true);
        setReviewFeedback(null);
        try {
            await apiClient.post('/api/reviews', {
                orderId: Number(selectedOrderId),
                reviewType: 'PRODUCT',
                rating: ratingInput,
                comment: commentInput.trim(),
            });
            setCommentInput('');
            setRatingInput(5);
            setReviewFeedback({ type: 'success', text: 'Thank you! Your verified product rating has been published.' });
            await loadProductAndReviews();
        }
        catch (err) {
            setReviewFeedback({
                type: 'error',
                text: err.response?.data?.message || 'Unable to submit review right now.',
            });
        }
        finally {
            setSubmittingReview(false);
        }
    };
    const handleAddToCart = async () => {
        if (!product)
            return;
        if (!token || !user) {
            navigate('/login');
            return;
        }
        try {
            setAdding(true);
            await addToCart(product.id, quantity);
            setFeedback({ type: 'success', text: `Added ${quantity} × "${product.title}" to cart.` });
        }
        catch (err) {
            setFeedback({ type: 'error', text: err.response?.data?.message || 'Unable to add to cart.' });
        }
        finally {
            setAdding(false);
        }
    };
    const handleToggleWishlist = async () => {
        if (!product)
            return;
        if (!token || !user) {
            navigate('/login');
            return;
        }
        try {
            if (inWishlist) {
                await apiClient.delete(`/api/wishlist/${product.id}`);
                setInWishlist(false);
            }
            else {
                await apiClient.post(`/api/wishlist/${product.id}`);
                setInWishlist(true);
            }
        }
        catch {
            // Ignore
        }
    };
    const body = loading ? (<div className="max-w-6xl mx-auto px-4 py-12 text-sm text-[#4A5D54]">Loading product details...</div>) : !product ? (<div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
      <h1 className="font-display text-2xl font-bold text-[#0E1F17]">Product not found</h1>
      <Link to="/marketplace" className="text-sm font-semibold text-emerald-700 hover:underline">
        Return to Marketplace
      </Link>
    </div>) : (<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      <Link to="/marketplace" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A5D54] hover:text-[#0E1F17]">
        <ArrowLeft className="w-3.5 h-3.5"/>
        <span>Back to Marketplace</span>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Image Gallery */}
        <div className="lg:col-span-6 space-y-3">
          <div className="relative bg-white border border-[#E2E8E4] rounded-2xl overflow-hidden group">
            <CatalogVisual title={product.title} category={product.category} imageUrl={selectedImage} className="h-80 sm:h-96 w-full"/>
            {gallery.length > 0 && (<button type="button" onClick={() => setLightboxOpen(true)} aria-label="Zoom product photo" className="absolute top-3 right-3 p-2 rounded-full bg-white/95 border border-[#E2E8E4] text-[#0E1F17] hover:bg-emerald-50 shadow-xs cursor-pointer">
                <Expand className="w-4 h-4"/>
              </button>)}
            {gallery.length > 1 && (<>
                <button type="button" onClick={() => handleStepImage(-1)} aria-label="Previous product image" className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/95 border border-[#E2E8E4] text-[#0E1F17] hover:bg-emerald-50 shadow-sm cursor-pointer">
                  <ChevronLeft className="w-4 h-4"/>
                </button>
                <button type="button" onClick={() => handleStepImage(1)} aria-label="Next product image" className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/95 border border-[#E2E8E4] text-[#0E1F17] hover:bg-emerald-50 shadow-sm cursor-pointer">
                  <ChevronRight className="w-4 h-4"/>
                </button>
                <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-[#0E1F17]/80 text-white font-mono text-[11px] font-semibold">
                  {activeGalleryIndex + 1} / {gallery.length}
                </span>
              </>)}
          </div>
          {gallery.length > 1 && (<div className="flex flex-wrap gap-2.5">
              {gallery.map((url, idx) => (<button key={`${url}-${idx}`} type="button" onClick={() => setSelectedImage(url)} aria-label={`View image ${idx + 1}`} className={`w-16 h-16 rounded-xl overflow-hidden border-2 cursor-pointer transition-all ${selectedImage === url ? 'border-emerald-700 ring-2 ring-emerald-600/20' : 'border-[#E2E8E4] hover:border-emerald-400'}`}>
                  <img src={resolveMediaUrl(url) || ''} alt={`${product.title} view ${idx + 1}`} className="w-full h-full object-cover"/>
                </button>))}
            </div>)}
        </div>

        {/* Purchase Panel */}
        <div className="lg:col-span-6 bg-white border border-[#E2E8E4] rounded-2xl p-6 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
              {product.category}
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#0E1F17]">
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500"/>
              {Number(product.averageRating ?? 0).toFixed(1)} ({product.reviewCount ?? 0} reviews)
            </span>
          </div>

          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0E1F17]">{product.title}</h1>
            <Link to={`/stores/${product.sellerId}`} className="inline-flex items-center gap-1.5 mt-2 text-sm font-semibold text-emerald-700 hover:underline">
              <Store className="w-4 h-4"/>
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
              <Clock className="w-3.5 h-3.5 text-emerald-700"/>
              <span>Recommended transit window: within {product.maxTransitMinutes} minutes</span>
            </div>
          </div>

          {feedback && (<div className={`p-3 rounded-xl border flex items-center gap-2 text-xs font-semibold ${feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-800'}`}>
              {feedback.type === 'success' ? <Check className="w-4 h-4"/> : <AlertCircle className="w-4 h-4"/>}
              <span>{feedback.text}</span>
            </div>)}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <div className="flex items-center border border-[#E2E8E4] rounded-xl overflow-hidden bg-[#FAFBF9]">
              <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="px-3 py-2 text-sm font-bold hover:bg-white cursor-pointer">
                -
              </button>
              <span className="px-3 py-2 font-mono text-sm font-semibold tabular-nums">{quantity}</span>
              <button type="button" onClick={() => setQuantity((q) => Math.min(product.stockQuantity ?? 25, q + 1))} className="px-3 py-2 text-sm font-bold hover:bg-white cursor-pointer">
                +
              </button>
            </div>

            <button type="button" disabled={adding || !product.isAvailable || (product.stockQuantity ?? 25) <= 0} onClick={handleAddToCart} className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-emerald-800/50 disabled:text-white/80 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors cursor-pointer">
              <ShoppingCart className="w-4 h-4"/>
              <span>{adding ? 'Adding...' : 'Add to Cart'}</span>
            </button>

            <button type="button" onClick={handleToggleWishlist} className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${inWishlist
            ? 'bg-rose-50 border-rose-200 text-rose-700'
            : 'bg-white border-[#E2E8E4] text-[#0E1F17] hover:bg-slate-50'}`}>
              <Heart className={`w-4 h-4 ${inWishlist ? 'fill-rose-600 text-rose-600' : ''}`}/>
              <span>{inWishlist ? 'Saved' : 'Wishlist'}</span>
            </button>
          </div>

          <div className="flex items-start gap-2.5 text-xs text-[#4A5D54] pt-2 border-t border-[#E2E8E4]">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5"/>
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
            <MapPin className="w-4 h-4 text-emerald-700"/>
            <span>Storefront Pickup Origin</span>
          </div>
          <p className="text-xs text-[#4A5D54]">{product.pickupAddress}</p>
          <DeliveryMap pickup={{ lat: product.pickupLatitude, lng: product.pickupLongitude, label: product.sellerName || 'Storefront' }} height="240px"/>
        </div>

        <div className="lg:col-span-7 bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0E1F17]">
                Product Ratings &amp; Verified Buyer Reviews
              </h2>
              <p className="text-xs text-[#4A5D54]">
                Every rating is tied to an OTP-verified completed neighborhood delivery.
              </p>
            </div>
            {starFilter && (<button type="button" onClick={() => setStarFilter(null)} className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer">
                Showing {starFilter}★ reviews • Clear filter
              </button>)}
          </div>

          {/* Rating Summary + Star Distribution Bars */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 p-4 rounded-2xl bg-[#FAFBF9] border border-[#E2E8E4]">
            <div className="sm:col-span-4 flex flex-col items-center justify-center sm:border-r border-[#E2E8E4] sm:pr-4 py-2">
              <div className="font-mono text-4xl font-extrabold text-[#0E1F17] tabular-nums">
                {ratingSummary.avg.toFixed(1)}
              </div>
              <div className="flex items-center gap-1 my-1.5" aria-label={`Rated ${ratingSummary.avg.toFixed(1)} out of 5`}>
                {[1, 2, 3, 4, 5].map((starVal) => (<Star key={starVal} className={`w-4 h-4 ${starVal <= Math.round(ratingSummary.avg) ? 'text-amber-500 fill-amber-500' : 'text-slate-300'}`}/>))}
              </div>
              <div className="text-xs text-[#4A5D54] font-medium">
                {ratingSummary.total} {ratingSummary.total === 1 ? 'verified review' : 'verified reviews'}
              </div>
            </div>

            <div className="sm:col-span-8 space-y-1.5 flex flex-col justify-center">
              {[5, 4, 3, 2, 1].map((starVal) => {
                const count = ratingSummary.counts[starVal] || 0;
                const pct = ratingSummary.total > 0 ? Math.round((count / ratingSummary.total) * 100) : 0;
                const isSelected = starFilter === starVal;
                return (<button key={starVal} type="button" onClick={() => setStarFilter(isSelected ? null : starVal)} className={`w-full flex items-center gap-2.5 text-xs py-0.5 px-1.5 rounded-lg transition-colors cursor-pointer ${isSelected ? 'bg-amber-50 ring-1 ring-amber-300' : 'hover:bg-white'}`}>
                    <span className="font-mono font-semibold text-[#0E1F17] w-8 text-left flex items-center gap-0.5 shrink-0">
                      {starVal} <Star className="w-3 h-3 text-amber-500 fill-amber-500"/>
                    </span>
                    <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div className="h-full bg-amber-500 rounded-full transition-all" style={{ width: `${pct}%` }}/>
                    </div>
                    <span className="font-mono text-[11px] text-[#4A5D54] w-12 text-right tabular-nums">
                      {count} ({pct}%)
                    </span>
                  </button>);
            })}
            </div>
          </div>

          {/* Direct Product Rating Form for Buyers With Eligible Delivered Orders */}
          {eligibleOrders.length > 0 && (<form onSubmit={handleSubmitProductReview} className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#0E1F17]">
                  <MessageSquarePlus className="w-4 h-4 text-emerald-700"/>
                  <span>Rate Your Delivered Purchase</span>
                </div>
                {eligibleOrders.length > 1 ? (<select value={selectedOrderId} onChange={(e) => setSelectedOrderId(e.target.value)} className="px-2.5 py-1 rounded-lg border border-emerald-300 bg-white text-xs font-mono">
                    {eligibleOrders.map((ord) => (<option key={ord.id} value={ord.id}>Order #{ord.id}</option>))}
                  </select>) : (<span className="font-mono text-[11px] text-emerald-800 font-semibold">
                    Verified Order #{eligibleOrders[0].id}
                  </span>)}
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#0E1F17]">Your Rating:</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((starVal) => (<button key={starVal} type="button" onClick={() => setRatingInput(starVal)} aria-label={`Rate ${starVal} stars`} className="p-1 cursor-pointer">
                      <Star className={`w-5 h-5 transition-colors ${starVal <= ratingInput ? 'text-amber-500 fill-amber-500' : 'text-slate-300 hover:text-amber-400'}`}/>
                    </button>))}
                </div>
                <span className="font-mono text-xs font-bold text-amber-700">{ratingInput}/5</span>
              </div>

              <textarea rows={2} value={commentInput} onChange={(e) => setCommentInput(e.target.value)} placeholder="Share quality, freshness, or packaging notes with local buyers..." className="w-full px-3 py-2 rounded-xl border border-[#E2E8E4] bg-white text-xs sm:text-sm focus:border-emerald-600 focus:outline-none"/>

              <div className="flex flex-wrap items-center justify-between gap-2">
                {reviewFeedback && (<span className={`text-xs font-semibold ${reviewFeedback.type === 'success' ? 'text-emerald-800' : 'text-rose-700'}`}>
                    {reviewFeedback.text}
                  </span>)}
                <button type="submit" disabled={submittingReview} className="ml-auto px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-emerald-800/50 text-white text-xs font-semibold cursor-pointer">
                  {submittingReview ? 'Submitting...' : 'Submit Verified Review'}
                </button>
              </div>
            </form>)}

          {eligibleOrders.length === 0 && reviewFeedback?.type === 'success' && (<div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900">
              {reviewFeedback.text}
            </div>)}

          {/* Review Cards */}
          {filteredReviews.length === 0 ? (<p className="text-sm text-[#4A5D54]">
              {reviews.length === 0
                ? 'No buyer reviews recorded for this product yet. Delivered order buyers can rate this product directly here after OTP handoff.'
                : `No ${starFilter}★ reviews found for this product.`}
            </p>) : (<div className="space-y-4 divide-y divide-[#E2E8E4]/70">
              {filteredReviews.map((rev) => (<div key={rev.id} className="pt-4 first:pt-0 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#0E1F17]">{rev.reviewerName}</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold">
                        Verified Purchase
                      </span>
                    </div>
                    <div className="flex items-center gap-1" aria-label={`${rev.rating} out of 5 stars`}>
                      {[1, 2, 3, 4, 5].map((s) => (<Star key={s} className={`w-3.5 h-3.5 ${s <= rev.rating ? 'text-amber-500 fill-amber-500' : 'text-slate-300'}`}/>))}
                      <span className="font-mono text-xs font-semibold text-[#0E1F17] ml-1">{rev.rating}/5</span>
                    </div>
                  </div>
                  {rev.comment && <p className="text-sm text-[#4A5D54] leading-relaxed">{rev.comment}</p>}
                  <div className="text-[11px] text-slate-400">
                    Order #{rev.orderId} • {new Date(rev.createdAt).toLocaleDateString()}
                  </div>
                </div>))}
            </div>)}
        </div>
      </div>

      {/* Fullscreen Photo Lightbox Modal */}
      {lightboxOpen && selectedImage && (<div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Product photo preview">
          <button type="button" onClick={() => setLightboxOpen(false)} aria-label="Close image preview" className="absolute top-5 right-5 p-2.5 rounded-full bg-white text-[#0E1F17] hover:bg-slate-100 cursor-pointer shadow-lg">
            <X className="w-5 h-5"/>
          </button>
          <div className="max-w-3xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl">
            <img src={resolveMediaUrl(selectedImage) || ''} alt={product.title} className="w-full max-h-[78vh] object-contain bg-[#FAFBF9]"/>
          </div>
        </div>)}
    </div>);
    return user && token ? <MainLayout>{body}</MainLayout> : <PublicLayout>{body}</PublicLayout>;
};
