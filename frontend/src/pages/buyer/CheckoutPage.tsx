import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../api/client';
import { CheckoutPreviewDto, CheckoutResultDto, SavedAddressDto } from '../../types';
import { useCart } from '../../context/CartContext';
import { useWallet } from '../../context/WalletContext';
import { MainLayout } from '../../layouts/MainLayout';
import { AddressMapPicker } from '../../components/AddressMapPicker';
import {
  MapPin,
  ShieldCheck,
  Wallet,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  Store,
  Clock,
  ArrowRight,
} from 'lucide-react';

export const CheckoutPage: React.FC = () => {
  const { refreshCart } = useCart();
  const { refreshWallet } = useWallet();

  const [addresses, setAddresses] = useState<SavedAddressDto[]>([]);
  const [mode, setMode] = useState<'saved' | 'custom'>('saved');
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [customAddress, setCustomAddress] = useState('Indiranagar 100ft Rd, Bengaluru');
  const [customLat, setCustomLat] = useState(12.9719);
  const [customLng, setCustomLng] = useState(77.6412);

  const [preview, setPreview] = useState<CheckoutPreviewDto | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<CheckoutResultDto | null>(null);

  useEffect(() => {
    apiClient
      .get<SavedAddressDto[]>('/api/addresses')
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : [];
        setAddresses(list);
        if (list.length > 0) {
          const def = list.find((a) => a.isDefault) || list[0];
          setSelectedAddressId(def.id);
          setMode('saved');
        } else {
          setMode('custom');
        }
      })
      .catch(() => setMode('custom'));
  }, []);

  const fetchPreview = useCallback(async () => {
    if (mode === 'saved' && !selectedAddressId) return;
    if (mode === 'custom' && !customAddress.trim()) return;

    setLoadingPreview(true);
    setPreviewError(null);
    try {
      const payload =
        mode === 'saved'
          ? { addressId: selectedAddressId }
          : { dropAddress: customAddress, dropLatitude: customLat, dropLongitude: customLng };
      const res = await apiClient.post<CheckoutPreviewDto>('/api/cart/checkout-preview', payload);
      setPreview(res.data);
    } catch (err: any) {
      setPreview(null);
      setPreviewError(err.response?.data?.message || 'Unable to compute checkout preview.');
    } finally {
      setLoadingPreview(false);
    }
  }, [mode, selectedAddressId, customAddress, customLat, customLng]);

  useEffect(() => {
    fetchPreview();
  }, [fetchPreview]);

  const handleConfirmOrder = async () => {
    if (!preview?.canCheckout) return;
    setSubmitting(true);
    setPreviewError(null);
    try {
      const payload =
        mode === 'saved'
          ? { addressId: selectedAddressId }
          : { dropAddress: customAddress, dropLatitude: customLat, dropLongitude: customLng };
      const res = await apiClient.post<CheckoutResultDto>('/api/cart/checkout', payload);
      setResult(res.data);
      await Promise.all([refreshCart(), refreshWallet()]);
    } catch (err: any) {
      setPreviewError(err.response?.data?.message || 'Checkout failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    return (
      <MainLayout>
        <div className="max-w-3xl mx-auto bg-white border border-[#E2E8E4] rounded-2xl p-8 space-y-6">
          <div className="flex items-start gap-3 p-4 rounded-xl bg-emerald-50 border border-emerald-200">
            <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <h1 className="font-display text-2xl font-bold text-emerald-950">
                Orders Placed &amp; Escrow Locked
              </h1>
              <p className="text-sm text-emerald-900 mt-1">
                Checkout group <span className="font-mono font-bold">{result.orderGroupId}</span> created{' '}
                {result.orders.length} parcel order(s). Remaining wallet balance:{' '}
                <span className="font-mono font-bold tabular-nums">
                  ₹{Number(result.remainingWalletBalance).toFixed(2)}
                </span>
                .
              </p>
            </div>
          </div>

          <div className="divide-y divide-[#E2E8E4] border border-[#E2E8E4] rounded-xl overflow-hidden">
            {result.orders.map((ord) => (
              <div key={ord.id} className="p-4 flex flex-wrap items-center justify-between gap-3 bg-[#FAFBF9]">
                <div>
                  <div className="font-display font-bold text-sm text-[#0E1F17]">
                    Order #{ord.id} — {ord.productTitle} (×{ord.quantity ?? 1})
                  </div>
                  <div className="text-xs text-[#4A5D54]">
                    Merchant: {ord.sellerName} • Status: <span className="font-mono">{ord.status}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm font-bold text-[#0E1F17] tabular-nums">
                    ₹{Number(ord.totalAmount).toFixed(2)}
                  </span>
                  <Link
                    to={`/orders/${ord.id}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold"
                  >
                    <span>Order Details</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/orders"
              className="px-5 py-2.5 rounded-xl bg-[#0E1F17] text-white text-sm font-semibold"
            >
              Open Order History
            </Link>
            <Link
              to="/marketplace"
              className="px-5 py-2.5 rounded-xl border border-[#E2E8E4] text-sm font-semibold text-[#0E1F17]"
            >
              Continue Browsing
            </Link>
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <Link to="/cart" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A5D54] hover:text-[#0E1F17] mb-2">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Cart</span>
          </Link>
          <h1 className="font-display text-2xl font-bold text-[#0E1F17]">Escrow Checkout &amp; Grouping</h1>
          <p className="text-sm text-[#4A5D54]">
            Multi-seller carts split delivery bounties cleanly by storefront pickup so each commuter corridor leg locks atomically.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Drop Address Selection */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-[#0E1F17] flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-emerald-700" />
                  <span>Delivery Destination</span>
                </h2>
                <div className="flex gap-2">
                  {addresses.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setMode('saved')}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                        mode === 'saved'
                          ? 'bg-emerald-700 border-emerald-700 text-white'
                          : 'bg-white border-[#E2E8E4] text-[#4A5D54]'
                      }`}
                    >
                      Saved Addresses
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setMode('custom')}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                      mode === 'custom'
                        ? 'bg-emerald-700 border-emerald-700 text-white'
                        : 'bg-white border-[#E2E8E4] text-[#4A5D54]'
                    }`}
                  >
                    Pin Custom Location
                  </button>
                </div>
              </div>

              {mode === 'saved' && addresses.length > 0 ? (
                <div className="space-y-2.5">
                  {addresses.map((addr) => (
                    <label
                      key={addr.id}
                      className={`block p-4 rounded-xl border cursor-pointer transition-colors ${
                        selectedAddressId === addr.id
                          ? 'border-emerald-600 bg-emerald-50/40'
                          : 'border-[#E2E8E4] bg-[#FAFBF9]'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="savedAddress"
                          checked={selectedAddressId === addr.id}
                          onChange={() => setSelectedAddressId(addr.id)}
                          className="mt-1"
                        />
                        <div className="space-y-0.5 text-sm">
                          <div className="font-bold text-[#0E1F17]">
                            {addr.label} — {addr.recipientName}
                          </div>
                          <div className="text-xs text-[#4A5D54]">
                            {addr.addressLine}
                            {addr.landmark ? ` (${addr.landmark})` : ''}
                          </div>
                        </div>
                      </div>
                    </label>
                  ))}
                  <Link to="/addresses" className="inline-block text-xs font-semibold text-emerald-700 hover:underline">
                    + Manage Saved Addresses
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#0E1F17] mb-1">Delivery Address</label>
                    <input
                      type="text"
                      value={customAddress}
                      onChange={(e) => setCustomAddress(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm"
                    />
                  </div>
                  <AddressMapPicker
                    latitude={customLat}
                    longitude={customLng}
                    onChange={(lat, lng) => {
                      setCustomLat(lat);
                      setCustomLng(lng);
                    }}
                    height="220px"
                  />
                </div>
              )}
            </div>

            {/* Storefront Grouping Breakdown */}
            {preview && (
              <div className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-[#0E1F17]">
                  Storefront Corridor Breakdown
                </h2>
                <div className="space-y-3">
                  {preview.sellerGroups.map((grp) => (
                    <div key={grp.sellerId} className="p-4 rounded-xl bg-[#FAFBF9] border border-[#E2E8E4] space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 font-display font-bold text-sm text-[#0E1F17]">
                          <Store className="w-4 h-4 text-emerald-700" />
                          <span>{grp.sellerName}</span>
                        </div>
                        <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                          Delivery Fee: ₹{Number(grp.suggestedDeliveryFee).toFixed(2)}
                        </span>
                      </div>
                      <div className="text-xs text-[#4A5D54] flex flex-wrap gap-3">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          Est. {grp.estimatedTransitMinutes ?? '15'} min ({grp.routingSource})
                        </span>
                        <span className="font-mono">{grp.requiredTier}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: Escrow Totals & Confirmation */}
          <aside className="lg:col-span-5 bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-5">
            <h2 className="font-display text-lg font-bold text-[#0E1F17]">Payment &amp; Escrow Summary</h2>

            {previewError && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{previewError}</span>
              </div>
            )}

            {loadingPreview ? (
              <div className="text-sm text-[#4A5D54]">Computing multi-seller corridor estimates...</div>
            ) : preview ? (
              <>
                {preview.warnings.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-1">
                    {preview.warnings.map((w) => (
                      <div key={w}>{w}</div>
                    ))}
                  </div>
                )}

                <div className="space-y-2.5 text-sm">
                  <div className="flex justify-between text-[#4A5D54]">
                    <span>Items Total</span>
                    <span className="font-mono font-semibold text-[#0E1F17] tabular-nums">
                      ₹{Number(preview.totalItemAmount).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#4A5D54]">
                    <span>Commuter Delivery Bounties</span>
                    <span className="font-mono font-semibold text-[#0E1F17] tabular-nums">
                      ₹{Number(preview.totalDeliveryFee).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-3 border-t border-[#E2E8E4] text-base font-bold text-[#0E1F17]">
                    <span>Total Escrow Lock</span>
                    <span className="font-mono text-emerald-700 tabular-nums">
                      ₹{Number(preview.grandTotal).toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[#FAFBF9] border border-[#E2E8E4] flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 font-semibold text-[#0E1F17]">
                    <Wallet className="w-4 h-4 text-emerald-700" />
                    <span>Available Wallet Balance</span>
                  </div>
                  <span
                    className={`font-mono font-bold tabular-nums ${
                      preview.sufficientBalance ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    ₹{Number(preview.walletAvailableBalance).toFixed(2)}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={!preview.canCheckout || submitting}
                  onClick={handleConfirmOrder}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-500 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{submitting ? 'Locking Escrow...' : 'Confirm & Lock Escrow'}</span>
                </button>
              </>
            ) : null}
          </aside>
        </div>
      </div>
    </MainLayout>
  );
};
