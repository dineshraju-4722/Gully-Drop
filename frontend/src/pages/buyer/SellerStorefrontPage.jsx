import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiClient } from '../../api/client';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../context/CartContext';
import { CatalogVisual, resolveMediaUrl } from '../../components/CatalogVisual';
import { DeliveryMap } from '../../components/DeliveryMap';
import { MainLayout } from '../../layouts/MainLayout';
import { PublicLayout } from '../../layouts/PublicLayout';
import { Store, ShieldCheck, Star, MapPin, ShoppingCart, ArrowLeft, Clock, AlertTriangle } from 'lucide-react';
export const SellerStorefrontPage = () => {
    const { sellerId } = useParams();
    const { user, token } = useAuth();
    const { addToCart } = useCart();
    const navigate = useNavigate();
    const [storefront, setStorefront] = useState(null);
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [note, setNote] = useState(null);
    useEffect(() => {
        if (!sellerId)
            return;
        setLoading(true);
        Promise.all([
            apiClient.get(`/api/products/store/${sellerId}`),
            apiClient.get(`/api/reviews/seller/${sellerId}`).catch(() => ({ data: [] })),
        ])
            .then(([storeRes, revRes]) => {
            setStorefront(storeRes.data);
            setReviews(Array.isArray(revRes.data) ? revRes.data : []);
        })
            .catch(() => setStorefront(null))
            .finally(() => setLoading(false));
    }, [sellerId]);
    const handleAdd = async (productId, title) => {
        if (!token || !user) {
            navigate('/login');
            return;
        }
        try {
            await addToCart(productId, 1);
            setNote(`Added "${title}" to cart.`);
            setTimeout(() => setNote(null), 3000);
        }
        catch (err) {
            setNote(err.response?.data?.message || 'Unable to add item.');
        }
    };
    const content = loading ? (<div className="max-w-7xl mx-auto px-4 py-12 text-sm text-[#4A5D54]">Loading storefront...</div>) : !storefront ? (<div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-3">
      <h1 className="font-display text-2xl font-bold text-[#0E1F17]">Merchant storefront not found</h1>
      <Link to="/marketplace" className="text-sm font-semibold text-emerald-700 hover:underline">
        Browse Marketplace
      </Link>
    </div>) : (<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      <Link to="/marketplace" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A5D54] hover:text-[#0E1F17]">
        <ArrowLeft className="w-3.5 h-3.5"/>
        <span>All Marketplaces</span>
      </Link>

      {/* Storefront Hero Banner */}
      <div className="bg-white border border-[#E2E8E4] rounded-2xl overflow-hidden">
        {storefront.bannerUrl && (<img src={resolveMediaUrl(storefront.bannerUrl) || ''} alt={storefront.sellerName} className="w-full h-44 object-cover border-b border-[#E2E8E4]"/>)}
        <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
              <Store className="w-3.5 h-3.5"/> Verified Local Storefront
            </span>
            {storefront.kycStatus === 'VERIFIED' && (<span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                <ShieldCheck className="w-4 h-4"/> KYC Approved
              </span>)}
            {storefront.onHoliday ? (<span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-800">
                <AlertTriangle className="w-3.5 h-3.5"/> On Holiday {storefront.holidayNote ? `— ${storefront.holidayNote}` : ''}
              </span>) : storefront.isOpen === false ? (<span className="px-2.5 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                Currently Closed
              </span>) : storefront.openingHours ? (<span className="inline-flex items-center gap-1 text-xs text-[#4A5D54]">
                <Clock className="w-3.5 h-3.5"/> {storefront.openingHours}
              </span>) : null}
          </div>
          <h1 className="font-display text-3xl font-bold text-[#0E1F17]">{storefront.sellerName}</h1>
          {storefront.tagline && <p className="text-sm font-medium text-emerald-800">{storefront.tagline}</p>}
          {storefront.description && <p className="text-sm text-[#4A5D54]">{storefront.description}</p>}
          {storefront.pickupAddress && (<p className="inline-flex items-center gap-1.5 text-sm text-[#4A5D54]">
              <MapPin className="w-4 h-4 text-emerald-700 shrink-0"/>
              <span>{storefront.pickupAddress}</span>
            </p>)}
          <div className="flex flex-wrap gap-6 pt-2 text-xs">
            <div>
              <div className="text-[#4A5D54]">Seller Rating</div>
              <div className="font-mono text-base font-bold text-[#0E1F17] flex items-center gap-1 mt-0.5 tabular-nums">
                <Star className="w-4 h-4 fill-amber-500 text-amber-500"/>
                {Number(storefront.averageSellerRating).toFixed(1)} ({storefront.sellerReviewCount})
              </div>
            </div>
            <div>
              <div className="text-[#4A5D54]">Trust Score</div>
              <div className="font-mono text-base font-bold text-emerald-700 mt-0.5 tabular-nums">
                {storefront.trustScore}/100
              </div>
            </div>
            <div>
              <div className="text-[#4A5D54]">Active Listings</div>
              <div className="font-mono text-base font-bold text-[#0E1F17] mt-0.5 tabular-nums">
                {storefront.productCount}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          {storefront.pickupLatitude != null && storefront.pickupLongitude != null && (<DeliveryMap pickup={{ lat: storefront.pickupLatitude, lng: storefront.pickupLongitude, label: storefront.sellerName }} height="210px"/>)}
        </div>
        </div>
      </div>

      {note && (<div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900">
          {note}
        </div>)}

      {/* Storefront Catalog */}
      <div className="space-y-4">
        <h2 className="font-display text-xl font-bold text-[#0E1F17]">Available Store Inventory</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {storefront.products.map((prod) => (<div key={prod.id} className="bg-white border border-[#E2E8E4] rounded-2xl overflow-hidden flex flex-col justify-between">
              <Link to={`/products/${prod.id}`}>
                <CatalogVisual title={prod.title} category={prod.category} imageUrl={prod.imageUrl} className="h-36 w-full"/>
              </Link>
              <div className="p-4 space-y-2">
                <div className="flex items-center justify-between text-[11px] text-[#4A5D54]">
                  <span className="font-mono font-semibold text-emerald-700">{prod.category}</span>
                  <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#0E1F17] tabular-nums">
                    <Star className="w-3 h-3 text-amber-500 fill-amber-500"/>
                    {Number(prod.averageRating ?? 0).toFixed(1)} ({prod.reviewCount ?? 0})
                  </span>
                </div>
                <Link to={`/products/${prod.id}`} className="font-display font-bold text-base text-[#0E1F17] hover:text-emerald-800 block">
                  {prod.title}
                </Link>
                <p className="text-xs text-[#4A5D54] line-clamp-2">{prod.description}</p>
                <div className="pt-2 flex items-center justify-between">
                  <span className="font-mono font-bold text-base text-[#0E1F17] tabular-nums">
                    ₹{Number(prod.price).toFixed(2)}
                  </span>
                  <button type="button" onClick={() => handleAdd(prod.id, prod.title)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer">
                    <ShoppingCart className="w-3.5 h-3.5"/>
                    <span>Add</span>
                  </button>
                </div>
              </div>
            </div>))}
        </div>
      </div>

      {/* Storefront Reviews */}
      <div className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-[#0E1F17]">Customer Reviews ({reviews.length})</h2>
        {reviews.length === 0 ? (<p className="text-sm text-[#4A5D54]">No seller reviews recorded yet.</p>) : (<div className="divide-y divide-[#E2E8E4]/70">
            {reviews.map((rev) => (<div key={rev.id} className="py-3 first:pt-0 space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-bold text-[#0E1F17]">{rev.reviewerName}</span>
                  <span className="font-mono text-xs text-amber-600 font-semibold">{rev.rating}/5 ★</span>
                </div>
                {rev.comment && <p className="text-sm text-[#4A5D54]">{rev.comment}</p>}
              </div>))}
          </div>)}
      </div>
    </div>);
    return user && token ? <MainLayout>{content}</MainLayout> : <PublicLayout>{content}</PublicLayout>;
};
