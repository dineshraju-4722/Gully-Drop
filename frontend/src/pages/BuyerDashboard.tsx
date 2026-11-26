import React, { useState, useEffect } from 'react';
import { apiClient } from '../api/client';
import { ProductDto, OrderDto, PackageTier } from '../types';
import { useAuth } from '../hooks/useAuth';
import { useWallet } from '../context/WalletContext';
import {
  ShoppingBag,
  Package,
  Clock,
  MapPin,
  CheckCircle,
  AlertCircle,
  ExternalLink,
  X,
  CreditCard,
  KeyRound,
  RotateCcw,
  Bike,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const BuyerDashboard: React.FC = () => {
  const { user } = useAuth();
  const { wallet, refreshWallet } = useWallet();

  const [products, setProducts] = useState<ProductDto[]>([]);
  const [myOrders, setMyOrders] = useState<OrderDto[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedProduct, setSelectedProduct] = useState<ProductDto | null>(null);

  // Order Placement Form state
  const [dropAddress, setDropAddress] = useState<string>('Indiranagar 100ft Road, Bengaluru');
  const [dropLat, setDropLat] = useState<number>(12.9784);
  const [dropLng, setDropLng] = useState<number>(77.6408);
  const [deliveryFee] = useState<number>(40.0);
  const [placingOrder, setPlacingOrder] = useState<boolean>(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [orderSuccess, setOrderSuccess] = useState<string | null>(null);

  // Delivery OTP reveal state
  const [revealedOtp, setRevealedOtp] = useState<{ [orderId: number]: string }>({});

  const fetchData = async () => {
    try {
      setLoading(true);
      const [prodRes, ordersRes] = await Promise.all([
        apiClient.get<ProductDto[]>('/api/products'),
        apiClient.get<OrderDto[]>('/api/orders/my-orders'),
      ]);
      setProducts(prodRes.data);
      setMyOrders(ordersRes.data);
    } catch (err) {
      console.error('Failed to load buyer data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;

    const totalCost = Number(selectedProduct.price) + deliveryFee;
    if (wallet && Number(wallet.availableBalance) < totalCost) {
      setOrderError(`Insufficient balance (₹${wallet.availableBalance}). Please top up in your wallet.`);
      return;
    }

    setPlacingOrder(true);
    setOrderError(null);

    try {
      await apiClient.post<OrderDto>('/api/orders', {
        productId: selectedProduct.id,
        dropLatitude: dropLat,
        dropLongitude: dropLng,
        dropAddress: dropAddress,
        deliveryFee: deliveryFee,
      });

      setOrderSuccess('Order placed and escrow locked successfully!');
      setSelectedProduct(null);
      await Promise.all([fetchData(), refreshWallet()]);
      setTimeout(() => setOrderSuccess(null), 4000);
    } catch (err: any) {
      setOrderError(err.response?.data?.message || 'Failed to place order.');
    } finally {
      setPlacingOrder(false);
    }
  };

  const handleRevealDeliveryOtp = async (orderId: number) => {
    try {
      const res = await apiClient.get<{ otp: string }>(`/api/deliveries/${orderId}/delivery-otp`);
      setRevealedOtp((prev) => ({ ...prev, [orderId]: res.data.otp }));
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to fetch delivery OTP');
    }
  };

  const handleCancelOrder = async (orderId: number) => {
    if (!confirm('Are you sure you want to cancel this order? Escrow balance will be refunded.')) return;
    try {
      await apiClient.post(`/api/orders/${orderId}/cancel`);
      await Promise.all([fetchData(), refreshWallet()]);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to cancel order');
    }
  };

  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  const getTierBadge = (tier: PackageTier) => {
    switch (tier) {
      case 'BACKPACK':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">Fits in Backpack</span>;
      case 'TWO_WHEELER_FOOTBOARD':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-800 border border-blue-200">Scooter Footboard</span>;
      case 'CAR_TRUNK':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-50 text-indigo-800 border border-indigo-200">Car Boot</span>;
    }
  };

  const getOrderStatusBadge = (status: string) => {
    switch (status) {
      case 'CREATED':
        return (
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
            Finding commuter neighbor...
          </span>
        );
      case 'MATCHED':
        return (
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200">
            Neighbor courier assigned
          </span>
        );
      case 'PICKED_UP':
      case 'IN_TRANSIT':
        return (
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-800 border border-purple-200 flex items-center gap-1.5 animate-pulse">
            <Bike className="w-3.5 h-3.5 text-purple-600" />
            On the way to your doorstep
          </span>
        );
      case 'DELIVERED':
      case 'COMPLETED':
        return (
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1">
            <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
            Delivered safely
          </span>
        );
      case 'CANCELLED':
        return <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-500 border border-slate-200">Cancelled & Refunded</span>;
      default:
        return <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-50 text-slate-600">{status}</span>;
    }
  };

  const quickAddresses = [
    { label: 'Koramangala 4th Block (Home)', address: 'Flat 302, 7th Main, Koramangala 4th Block, Bengaluru', lat: 12.9352, lng: 77.6245 },
    { label: 'Indiranagar 100ft Rd (Office)', address: '45, 100 Feet Rd, HAL 2nd Stage, Indiranagar, Bengaluru', lat: 12.9784, lng: 77.6408 },
    { label: 'HSR Layout Sector 2', address: 'Villa 14, 19th Main, HSR Layout Sector 2, Bengaluru', lat: 12.9116, lng: 77.6389 },
    { label: 'Bellandur EcoSpace', address: 'Outer Ring Rd, Bellandur, Bengaluru', lat: 12.9255, lng: 77.6841 },
  ];

  const categories = ['ALL', 'Bakery', 'Groceries', 'Pharmacy', 'Electronics', 'Documents', 'Gifts'];

  const filteredProducts = selectedCategory === 'ALL'
    ? products
    : products.filter(p => p.category?.toLowerCase() === selectedCategory.toLowerCase());

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 rounded-3xl p-8 text-white shadow-lg shadow-emerald-700/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight">Support your neighborhood shops</h1>
          <p className="text-emerald-100 text-sm mt-1 max-w-xl">
            Order fresh from local bakeries, grocers, and pharmacies. Neighbors already traveling along your route pick it up and deliver it home.
          </p>
          <div className="flex items-center gap-2 mt-3 text-xs text-emerald-100">
            <ShieldCheck className="w-4 h-4 text-emerald-300" />
            <span>Zero surge fees • Payment held in safe escrow until delivery</span>
          </div>
        </div>

        <div className="flex items-center gap-3 bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20">
          <CreditCard className="w-8 h-8 text-emerald-200" />
          <div>
            <div className="text-xs text-emerald-100">Escrow Balance</div>
            <div className="text-xl font-black">
              ₹{wallet?.availableBalance != null ? Number(wallet.availableBalance).toFixed(2) : '0.00'}
            </div>
          </div>
        </div>
      </div>

      {orderSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl flex items-center gap-3 text-sm">
          <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{orderSuccess}</span>
        </div>
      )}

      {/* Active Orders Section */}
      <section className="bg-white rounded-3xl p-6 shadow-xs border border-slate-200">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-emerald-600" />
            <h2 className="text-lg font-bold text-slate-900">Your Orders & Deliveries</h2>
          </div>
          <button
            onClick={fetchData}
            className="text-xs text-slate-500 hover:text-emerald-600 flex items-center gap-1 font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>

        {myOrders.length === 0 ? (
          <div className="text-center py-10 bg-slate-50 rounded-2xl border border-slate-100 text-slate-400 text-sm">
            You don't have any orders right now. Explore the neighborhood items listed below!
          </div>
        ) : (
          <div className="space-y-4">
            {myOrders.map((order) => (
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
                    <span>Drop: {order.dropAddress}</span>
                  </div>
                  <div className="text-xs text-slate-500">
                    Item: ₹{order.itemAmount} + Neighbor Bounty: ₹{order.deliveryFee} = <span className="font-bold text-slate-900">₹{order.totalAmount}</span> (Safely Reserved in Escrow)
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {/* Track & Chat link */}
                  <Link
                    to={`/tracking/${order.id}`}
                    className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-xl text-xs font-bold border border-emerald-200 flex items-center gap-1.5 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Live Track & Chat</span>
                  </Link>

                  {/* Delivery OTP reveal */}
                  {['PICKED_UP', 'IN_TRANSIT'].includes(order.status) && (
                    <button
                      onClick={() => handleRevealDeliveryOtp(order.id)}
                      className="px-3.5 py-2 bg-purple-50 hover:bg-purple-100 text-purple-800 rounded-xl text-xs font-bold border border-purple-200 flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-purple-600" />
                      <span>{revealedOtp[order.id] ? `Secret Drop Code: ${revealedOtp[order.id]}` : 'Show Secret Drop Code'}</span>
                    </button>
                  )}

                  {/* Cancel button if CREATED */}
                  {order.status === 'CREATED' && (
                    <button
                      onClick={() => handleCancelOrder(order.id)}
                      className="px-3 py-2 bg-slate-50 hover:bg-rose-50 text-slate-600 hover:text-rose-700 rounded-xl text-xs font-semibold border border-slate-200 transition-colors cursor-pointer"
                    >
                      Cancel Order
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Available Store Products Catalog */}
      <section>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-emerald-600" />
            <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Fresh in Your Neighborhood</h2>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  selectedCategory.toLowerCase() === cat.toLowerCase()
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat === 'ALL' ? 'All Items' : cat}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12 text-sm text-slate-400">Loading local items...</div>
        ) : filteredProducts.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-3xl border border-slate-200 text-slate-400 text-sm">
            No products found in this category. Switch to <span className="font-bold text-slate-700">My Shop</span> to list one!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="bg-white rounded-3xl p-6 border border-slate-200 hover:border-emerald-300 hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100">
                      {product.category}
                    </span>
                    {getTierBadge(product.packageTier)}
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 mb-1">{product.title}</h3>
                  <p className="text-xs text-slate-500 line-clamp-2 mb-4">{product.description}</p>

                  <div className="space-y-1.5 text-xs text-slate-600 pt-3 border-t border-slate-100">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">Store: {product.pickupAddress}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>Ready in ~{product.maxTransitMinutes} mins</span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">Price</span>
                    <span className="text-2xl font-black text-slate-900">₹{product.price}</span>
                  </div>

                  <button
                    onClick={() => {
                      setSelectedProduct(product);
                      setOrderError(null);
                    }}
                    className="py-2.5 px-5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                  >
                    Order for Delivery
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Place Order Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-100">
            <div className="p-6 bg-gradient-to-r from-emerald-600 to-teal-700 text-white flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold">Order for Delivery</h3>
                <p className="text-xs text-emerald-100">{selectedProduct.title}</p>
              </div>
              <button
                onClick={() => setSelectedProduct(null)}
                className="p-1 rounded-lg hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateOrder} className="p-6 space-y-4">
              {orderError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{orderError}</span>
                </div>
              )}

              {/* Price Breakdown */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Item Price:</span>
                  <span className="font-semibold text-slate-800">₹{selectedProduct.price}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Neighbor Courier Bounty:</span>
                  <span className="font-semibold text-slate-800">₹{deliveryFee.toFixed(2)}</span>
                </div>
                <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-sm text-slate-900">
                  <span>Total (Held in Escrow):</span>
                  <span className="text-emerald-700">₹{(Number(selectedProduct.price) + deliveryFee).toFixed(2)}</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1 italic">
                  * Funds remain safe in escrow until you verify delivery with your 6-digit code.
                </p>
              </div>

              {/* Quick Address Presets */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Quick Address Presets</label>
                <div className="grid grid-cols-2 gap-2">
                  {quickAddresses.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setDropAddress(preset.address);
                        setDropLat(preset.lat);
                        setDropLng(preset.lng);
                      }}
                      className="text-left p-2.5 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-200 border border-slate-200 rounded-xl text-[11px] transition-all cursor-pointer"
                    >
                      <div className="font-bold text-slate-800">{preset.label}</div>
                      <div className="text-slate-400 truncate">{preset.address}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Your Delivery Address</label>
                <input
                  type="text"
                  required
                  value={dropAddress}
                  onChange={(e) => setDropAddress(e.target.value)}
                  placeholder="Street, locality, landmark"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:bg-white text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">Latitude</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={dropLat}
                    onChange={(e) => setDropLat(parseFloat(e.target.value))}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">Longitude</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={dropLng}
                    onChange={(e) => setDropLng(parseFloat(e.target.value))}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={placingOrder}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow-md shadow-emerald-600/20 transition-all disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2 mt-2"
              >
                {placingOrder ? 'Locking Escrow & Placing Order...' : `Confirm & Reserve ₹${(Number(selectedProduct.price) + deliveryFee).toFixed(2)}`}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
