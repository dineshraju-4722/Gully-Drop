import React, { useState, useEffect } from 'react';
import { apiClient } from '../api/client';
import { ProductDto, OrderDto, PackageTier } from '../types';
import { useAuth } from '../hooks/useAuth';
import {
  Store,
  PlusCircle,
  Package,
  MapPin,
  Clock,
  KeyRound,
  CheckCircle,
  AlertCircle,
  RotateCcw,
  Tag,
  Boxes,
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const SellerDashboard: React.FC = () => {
  const { user } = useAuth();

  const [products, setProducts] = useState<ProductDto[]>([]);
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [showAddForm, setShowAddForm] = useState<boolean>(false);

  // New Product Form
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('250.00');
  const [category, setCategory] = useState('Groceries');
  const [packageTier, setPackageTier] = useState<PackageTier>('BACKPACK');
  const [maxTransitMinutes, setMaxTransitMinutes] = useState(45);
  const [pickupAddress, setPickupAddress] = useState('MG Road Metro Station, Bengaluru');
  const [pickupLat, setPickupLat] = useState(12.9756);
  const [pickupLng, setPickupLng] = useState(77.6066);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Pickup OTP reveal mapping
  const [revealedPickupOtp, setRevealedPickupOtp] = useState<{ [orderId: number]: string }>({});

  const fetchData = async () => {
    try {
      setLoading(true);
      const [prodRes, ordersRes] = await Promise.all([
        apiClient.get<ProductDto[]>('/api/products'),
        apiClient.get<OrderDto[]>('/api/orders/my-orders'),
      ]);
      // Filter for this seller
      const myProds = prodRes.data.filter((p) => p.sellerId === user?.id);
      const mySellerOrders = ordersRes.data.filter((o) => o.sellerId === user?.id);
      setProducts(myProds);
      setOrders(mySellerOrders);
    } catch (err) {
      console.error('Failed to load seller data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user?.id]);

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await apiClient.post<ProductDto>('/api/products', {
        title,
        description,
        price: parseFloat(price),
        category,
        packageTier,
        maxTransitMinutes,
        pickupLatitude: pickupLat,
        pickupLongitude: pickupLng,
        pickupAddress,
      });

      setSuccessMsg('Product listed successfully for hyperlocal delivery!');
      setShowAddForm(false);
      // Reset form
      setTitle('');
      setDescription('');
      await fetchData();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Failed to list product');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevealPickupOtp = async (orderId: number) => {
    try {
      const res = await apiClient.get<{ otp: string }>(`/api/deliveries/${orderId}/pickup-otp`);
      setRevealedPickupOtp((prev) => ({ ...prev, [orderId]: res.data.otp }));
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to retrieve pickup OTP');
    }
  };

  const getOrderStatusBadge = (status: string) => {
    switch (status) {
      case 'CREATED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">Matching Commuter</span>;
      case 'MATCHED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">Commuter On The Way</span>;
      case 'PICKED_UP':
      case 'IN_TRANSIT':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200">Package Handed Over</span>;
      case 'DELIVERED':
      case 'COMPLETED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">Payout Released</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600">{status}</span>;
    }
  };

  const storePresets = [
    { name: 'Indiranagar (12th Main)', address: '84, 12th Main Road, HAL 2nd Stage, Indiranagar, Bengaluru', lat: 12.9716, lng: 77.6412 },
    { name: 'Koramangala (4th Block)', address: '22, 80 Feet Road, Koramangala 4th Block, Bengaluru', lat: 12.9352, lng: 77.6245 },
    { name: 'HSR Layout (Sector 1)', address: '14, 27th Main Rd, HSR Layout Sector 1, Bengaluru', lat: 12.9116, lng: 77.6389 },
    { name: 'Jayanagar (4th Block)', address: 'Shop 12, 11th Main Rd, Jayanagar 4th Block, Bengaluru', lat: 12.9298, lng: 77.5833 },
  ];

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-slate-900 rounded-3xl p-8 text-white shadow-lg shadow-blue-700/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight">Your Neighborhood Storefront</h1>
          <p className="text-blue-100 text-sm mt-1 max-w-xl">
            Sell directly to nearby customers without steep commission surcharges. Commuters passing by your counter pick up packages and deliver them along their route.
          </p>
        </div>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="px-5 py-3 bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white font-bold text-sm rounded-2xl shadow-lg shadow-emerald-500/25 flex items-center gap-2 transition-all cursor-pointer"
        >
          <PlusCircle className="w-5 h-5" />
          <span>{showAddForm ? 'Close Form' : 'List an Item for Sale'}</span>
        </button>
      </div>

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl flex items-center gap-3 text-sm">
          <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Product Creation Form */}
      {showAddForm && (
        <div className="bg-white rounded-3xl p-6 shadow-md border border-blue-200 animate-in fade-in duration-200">
          <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-100">
            <Store className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-bold text-slate-900">List an Item from Your Shop</h2>
          </div>

          {errorMsg && (
            <div className="p-3 mb-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Quick Store Location Presets */}
          <div className="mb-4">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Popular Store Pickup Locality Presets
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {storePresets.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => {
                    setPickupAddress(preset.address);
                    setPickupLat(preset.lat);
                    setPickupLng(preset.lng);
                  }}
                  className="p-2.5 bg-blue-50/60 hover:bg-blue-100/80 border border-blue-200 rounded-xl text-left transition-all cursor-pointer"
                >
                  <div className="font-bold text-xs text-blue-950 truncate">{preset.name}</div>
                  <div className="text-[10px] text-blue-700 truncate">{preset.address}</div>
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleCreateProduct} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Product Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Fresh Artisan Sourdough Bread"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Price (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="250.00"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white text-slate-800"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Freshly baked in wood fired oven. Packaged safely in paper bag."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white text-slate-800"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                >
                  <option value="Groceries">Groceries</option>
                  <option value="Bakery">Bakery</option>
                  <option value="Electronics">Electronics</option>
                  <option value="Documents">Documents</option>
                  <option value="Pharmacy">Pharmacy</option>
                  <option value="Gifts">Gifts</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Package Tier</label>
                <select
                  value={packageTier}
                  onChange={(e) => setPackageTier(e.target.value as PackageTier)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                >
                  <option value="BACKPACK">Backpack (Fits bike bag)</option>
                  <option value="TWO_WHEELER_FOOTBOARD">Two-Wheeler Footboard</option>
                  <option value="CAR_TRUNK">Car Trunk</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Max Transit (Minutes)</label>
                <input
                  type="number"
                  value={maxTransitMinutes}
                  onChange={(e) => setMaxTransitMinutes(parseInt(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-1">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Pickup Address</label>
                <input
                  type="text"
                  required
                  value={pickupAddress}
                  onChange={(e) => setPickupAddress(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Pickup Lat</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={pickupLat}
                  onChange={(e) => setPickupLat(parseFloat(e.target.value))}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Pickup Lng</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={pickupLng}
                  onChange={(e) => setPickupLng(parseFloat(e.target.value))}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Listing...' : 'Publish Product'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Incoming Orders Section */}
      <section className="bg-white rounded-3xl p-6 shadow-xs border border-slate-200">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <Boxes className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-bold text-slate-900">Incoming Orders for Fulfillment</h2>
          </div>
          <button
            onClick={fetchData}
            className="text-xs text-slate-500 hover:text-blue-600 flex items-center gap-1 font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>

        {orders.length === 0 ? (
          <div className="text-center py-10 bg-slate-50 rounded-2xl border border-slate-100 text-slate-400 text-sm">
            No customer orders placed yet for your items.
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div
                key={order.id}
                className="p-5 rounded-2xl border border-slate-200 hover:border-slate-300 bg-white transition-all shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-3">
                    <span className="font-black text-slate-900 text-base">
                      {order.productTitle || `Order #${order.id}`}
                    </span>
                    {getOrderStatusBadge(order.status)}
                  </div>
                  <div className="text-xs text-slate-500 flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>Drop Destination: {order.dropAddress}</span>
                  </div>
                  <div className="text-xs text-slate-400">
                    Item Value: <span className="font-bold text-slate-800">₹{order.itemAmount}</span> (Guaranteed Escrow Payout upon Delivery)
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {/* Pickup OTP reveal card */}
                  {order.status === 'MATCHED' && (
                    <button
                      onClick={() => handleRevealPickupOtp(order.id)}
                      className="px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-xl text-xs font-bold border border-emerald-200 flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <KeyRound className="w-4 h-4 text-emerald-600" />
                      <span>{revealedPickupOtp[order.id] ? `Handover Code: ${revealedPickupOtp[order.id]}` : 'Show Pickup Handover Code'}</span>
                    </button>
                  )}

                  <Link
                    to={`/tracking/${order.id}`}
                    className="px-3.5 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold border border-slate-200 flex items-center gap-1.5 transition-colors"
                  >
                    Chat with Courier
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Listed Products Inventory */}
      <section>
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <Tag className="w-5 h-5 text-blue-600" />
            <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Your Listed Inventory</h2>
          </div>
          <span className="text-xs font-semibold text-slate-500">{products.length} products active</span>
        </div>

        {products.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-3xl border border-slate-200 text-slate-400 text-sm">
            You haven't listed any items yet. Click <span className="font-bold text-slate-700">"List New Product"</span> above to start selling!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((p) => (
              <div key={p.id} className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs">
                <div className="flex justify-between items-start mb-2">
                  <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100">
                    {p.category}
                  </span>
                  <span className="text-sm font-black text-slate-900">₹{p.price}</span>
                </div>
                <h3 className="font-bold text-slate-800 text-base mb-1">{p.title}</h3>
                <p className="text-xs text-slate-500 line-clamp-2 mb-3">{p.description}</p>
                <div className="text-[11px] text-slate-400 border-t border-slate-100 pt-3 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                  <span className="truncate">{p.pickupAddress}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
