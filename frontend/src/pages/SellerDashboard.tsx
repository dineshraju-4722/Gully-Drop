import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../api/client';
import {
  OrderDto,
  OrderStatus,
  PackageTier,
  ProductDto,
  SellerAnalyticsDto,
  SellerStoreDto,
} from '../types';
import { useAuth } from '../hooks/useAuth';
import { CatalogVisual, resolveMediaUrl } from '../components/CatalogVisual';
import { AddressMapPicker } from '../components/AddressMapPicker';
import {
  Store,
  PlusCircle,
  Package,
  KeyRound,
  AlertTriangle,
  BarChart3,
  Download,
  Edit2,
  Trash2,
  CheckCircle2,
  Upload,
  Search,
  ExternalLink,
  Eye,
  EyeOff,
} from 'lucide-react';

type SellerTab = 'analytics' | 'products' | 'orders' | 'storefront';

export const SellerDashboard: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [activeTab, setActiveTab] = useState<SellerTab>('analytics');

  const [products, setProducts] = useState<ProductDto[]>([]);
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [analytics, setAnalytics] = useState<SellerAnalyticsDto | null>(null);
  const [storeProfile, setStoreProfile] = useState<SellerStoreDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Orders filter
  const [orderQuery, setOrderQuery] = useState('');
  const [orderStatus, setOrderStatus] = useState<OrderStatus | ''>('');
  const [revealedOtps, setRevealedOtps] = useState<Record<number, string>>({});

  // Product Form Modal/Drawer
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('250.00');
  const [category, setCategory] = useState('Groceries');
  const [packageTier, setPackageTier] = useState<PackageTier>('BACKPACK');
  const [maxTransitMinutes, setMaxTransitMinutes] = useState(45);
  const [stockQuantity, setStockQuantity] = useState(25);
  const [lowStockThreshold, setLowStockThreshold] = useState(5);
  const [pickupAddress, setPickupAddress] = useState('MG Road Metro Station, Bengaluru');
  const [pickupLatitude, setPickupLatitude] = useState(12.9756);
  const [pickupLongitude, setPickupLongitude] = useState(77.6066);
  const [imageUrl, setImageUrl] = useState('');
  const [savingProduct, setSavingProduct] = useState(false);

  // Storefront Settings Form
  const [storeName, setStoreName] = useState('');
  const [tagline, setTagline] = useState('');
  const [storeDesc, setStoreDesc] = useState('');
  const [primaryCategory, setPrimaryCategory] = useState('Groceries & Bakery');
  const [logoUrl, setLogoUrl] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [addressLine, setAddressLine] = useState('Indiranagar 100ft Rd, Bengaluru');
  const [storeLat, setStoreLat] = useState(12.9719);
  const [storeLng, setStoreLng] = useState(77.6412);
  const [openingHours, setOpeningHours] = useState('08:30 - 21:30');
  const [isOpen, setIsOpen] = useState(true);
  const [onHoliday, setOnHoliday] = useState(false);
  const [holidayNote, setHolidayNote] = useState('');
  const [savingStore, setSavingStore] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [prodRes, ordRes, anaRes, storeRes] = await Promise.all([
        apiClient.get<ProductDto[]>('/api/products/seller'),
        apiClient.get<OrderDto[]>('/api/seller/orders', {
          params: {
            ...(orderStatus ? { status: orderStatus } : {}),
            ...(orderQuery.trim() ? { q: orderQuery.trim() } : {}),
          },
        }),
        apiClient.get<SellerAnalyticsDto>('/api/seller/analytics'),
        apiClient.get<SellerStoreDto | null>('/api/seller/store'),
      ]);

      setProducts(Array.isArray(prodRes.data) ? prodRes.data : []);
      setOrders(Array.isArray(ordRes.data) ? ordRes.data : []);
      setAnalytics(anaRes.data);

      const sp = storeRes.data;
      setStoreProfile(sp);
      if (sp) {
        setStoreName(sp.storeName);
        setTagline(sp.tagline || '');
        setStoreDesc(sp.description || '');
        setPrimaryCategory(sp.primaryCategory || '');
        setLogoUrl(sp.logoUrl || '');
        setBannerUrl(sp.bannerUrl || '');
        setAddressLine(sp.addressLine);
        setStoreLat(sp.latitude);
        setStoreLng(sp.longitude);
        setOpeningHours(sp.openingHours || '09:00 - 21:00');
        setIsOpen(sp.isOpen);
        setOnHoliday(sp.onHoliday);
        setHolidayNote(sp.holidayNote || '');
      } else if (user) {
        setStoreName(`${user.fullName}'s Local Store`);
      }
    } finally {
      setLoading(false);
    }
  }, [orderQuery, orderStatus, user]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleUploadImage = async (
    file: File,
    folder: string,
    onSuccess: (url: string) => void
  ) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', folder);
    try {
      const res = await apiClient.post<{ fileUrl: string }>('/api/media/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      onSuccess(res.data.fileUrl);
      setFeedback({ type: 'success', text: 'Image uploaded and attached cleanly.' });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Image upload failed.' });
    }
  };

  const openCreateModal = () => {
    setEditingProductId(null);
    setTitle('');
    setDescription('');
    setPrice('250.00');
    setCategory(storeProfile?.primaryCategory || 'Groceries');
    setPackageTier('BACKPACK');
    setMaxTransitMinutes(45);
    setStockQuantity(25);
    setLowStockThreshold(5);
    setPickupAddress(storeProfile?.addressLine || 'MG Road Metro Station, Bengaluru');
    setPickupLatitude(storeProfile?.latitude || 12.9756);
    setPickupLongitude(storeProfile?.longitude || 77.6066);
    setImageUrl('');
    setShowProductForm(true);
    setActiveTab('products');
  };

  const openEditModal = (p: ProductDto) => {
    setEditingProductId(p.id);
    setTitle(p.title);
    setDescription(p.description || '');
    setPrice(String(p.price));
    setCategory(p.category);
    setPackageTier(p.packageTier);
    setMaxTransitMinutes(p.maxTransitMinutes);
    setStockQuantity(p.stockQuantity ?? 25);
    setLowStockThreshold(p.lowStockThreshold ?? 5);
    setPickupAddress(p.pickupAddress);
    setPickupLatitude(p.pickupLatitude);
    setPickupLongitude(p.pickupLongitude);
    setImageUrl(p.imageUrl || '');
    setShowProductForm(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProduct(true);
    setFeedback(null);
    try {
      const payload = {
        title,
        description,
        price: parseFloat(price),
        category,
        packageTier,
        maxTransitMinutes,
        stockQuantity,
        lowStockThreshold,
        pickupAddress,
        pickupLatitude,
        pickupLongitude,
        imageUrl: imageUrl || null,
      };
      if (editingProductId != null) {
        await apiClient.put(`/api/products/${editingProductId}`, payload);
        setFeedback({ type: 'success', text: 'Product inventory updated.' });
      } else {
        await apiClient.post('/api/products', payload);
        setFeedback({ type: 'success', text: 'Product published to marketplace.' });
      }
      setShowProductForm(false);
      await loadAll();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Unable to save product.' });
    } finally {
      setSavingProduct(false);
    }
  };

  const handleToggleAvailability = async (productId: number) => {
    await apiClient.patch(`/api/products/${productId}/availability`);
    await loadAll();
  };

  const handleDeleteProduct = async (productId: number) => {
    try {
      const res = await apiClient.delete<{ outcome: string }>(`/api/products/${productId}`);
      setFeedback({ type: 'success', text: res.data?.outcome || 'Product updated.' });
      await loadAll();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Unable to remove product.' });
    }
  };

  const handleSaveStorefront = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingStore(true);
    setFeedback(null);
    try {
      await apiClient.put('/api/seller/store', {
        storeName,
        tagline,
        description: storeDesc,
        primaryCategory,
        logoUrl,
        bannerUrl,
        addressLine,
        latitude: storeLat,
        longitude: storeLng,
        openingHours,
        isOpen,
        onHoliday,
        holidayNote,
      });
      await refreshUser();
      await loadAll();
      setFeedback({ type: 'success', text: 'Storefront profile & operating schedule saved.' });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to save storefront settings.' });
    } finally {
      setSavingStore(false);
    }
  };

  const handleRevealPickupOtp = async (orderId: number) => {
    try {
      const res = await apiClient.get<{ otp: string }>(`/api/deliveries/${orderId}/pickup-otp`);
      setRevealedOtps((prev) => ({ ...prev, [orderId]: res.data.otp }));
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'OTP unavailable.' });
    }
  };

  const handleConfirmReady = async (orderId: number) => {
    await apiClient.post(`/api/seller/orders/${orderId}/ready-for-pickup`);
    setFeedback({ type: 'success', text: `Order #${orderId} flagged ready for commuter counter pickup.` });
    await loadAll();
  };

  const handleExportCsv = async () => {
    const res = await apiClient.get('/api/seller/orders/export', { responseType: 'blob' });
    const url = URL.createObjectURL(res.data as Blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'gullydrop-seller-orders.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-[#E2E8E4] rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
            Merchant Control Center
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0E1F17] mt-1">
            {storeProfile?.storeName || `${user?.fullName}'s Storefront`}
          </h1>
          <p className="text-sm text-[#4A5D54]">
            Manage storefront profile, stock levels, commuter counter OTP handoffs, and settled revenue.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {user && (
            <Link
              to={`/stores/${user.id}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2E8E4] bg-[#FAFBF9] hover:bg-white text-xs font-semibold text-[#0E1F17]"
            >
              <ExternalLink className="w-3.5 h-3.5 text-emerald-700" />
              <span>Public Storefront</span>
            </Link>
          )}
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2E8E4] bg-white hover:bg-slate-50 text-xs font-semibold text-[#0E1F17] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-emerald-700" />
            <span>Export Orders CSV</span>
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2E8E4] rounded-2xl p-4 space-y-1">
          <div className="text-xs text-[#4A5D54]">Settled Item Revenue</div>
          <div className="font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            ₹{Number(analytics?.realizedRevenue ?? 0).toFixed(2)}
          </div>
        </div>
        <div className="bg-white border border-[#E2E8E4] rounded-2xl p-4 space-y-1">
          <div className="text-xs text-[#4A5D54]">Pending Escrow In Transit</div>
          <div className="font-mono text-2xl font-bold text-[#0E1F17] tabular-nums">
            ₹{Number(analytics?.pendingEscrowRevenue ?? 0).toFixed(2)}
          </div>
        </div>
        <div className="bg-white border border-[#E2E8E4] rounded-2xl p-4 space-y-1">
          <div className="text-xs text-[#4A5D54]">Pending Counter Pickups</div>
          <div className="font-mono text-2xl font-bold text-[#0E1F17] tabular-nums">
            {analytics?.pendingPickupOrders ?? 0}
          </div>
        </div>
        <div className="bg-white border border-[#E2E8E4] rounded-2xl p-4 space-y-1">
          <div className="text-xs text-[#4A5D54] flex items-center gap-1">
            <span>Low-Stock Alerts</span>
            {(analytics?.lowStockCount ?? 0) > 0 && <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />}
          </div>
          <div className="font-mono text-2xl font-bold text-amber-700 tabular-nums">
            {analytics?.lowStockCount ?? 0}
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E2E8E4] pb-3">
        {(
          [
            { id: 'analytics', label: 'Analytics & Alerts', icon: BarChart3 },
            { id: 'products', label: `Catalog (${products.length})`, icon: Package },
            { id: 'orders', label: `Store Orders (${orders.length})`, icon: KeyRound },
            { id: 'storefront', label: 'Storefront Profile & Hours', icon: Store },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                active
                  ? 'bg-[#0E1F17] border-[#0E1F17] text-white'
                  : 'bg-white border-[#E2E8E4] text-[#4A5D54] hover:text-[#0E1F17]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {loading && !analytics ? (
        <div className="text-sm text-[#4A5D54]">Loading merchant dashboard...</div>
      ) : null}

      {/* TAB 1: ANALYTICS */}
      {activeTab === 'analytics' && analytics && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0E1F17]">Top Performing Items</h2>
            {analytics.topProducts.length === 0 ? (
              <p className="text-sm text-[#4A5D54]">No completed order revenue recorded yet.</p>
            ) : (
              <div className="divide-y divide-[#E2E8E4]/70">
                {analytics.topProducts.map((row) => (
                  <div key={row.productId} className="py-3 first:pt-0 flex items-center justify-between text-sm">
                    <div>
                      <div className="font-bold text-[#0E1F17]">{row.title}</div>
                      <div className="text-xs text-[#4A5D54]">{row.unitsSold} unit(s) delivered</div>
                    </div>
                    <div className="font-mono font-bold text-emerald-700 tabular-nums">
                      ₹{Number(row.grossRevenue).toFixed(2)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-6 bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0E1F17]">Low-Stock Inventory Warnings</h2>
            {analytics.lowStockProducts.length === 0 ? (
              <p className="text-sm text-[#4A5D54]">All active products exceed their configured low-stock threshold.</p>
            ) : (
              <div className="divide-y divide-[#E2E8E4]/70">
                {analytics.lowStockProducts.map((item) => (
                  <div key={item.id} className="py-3 first:pt-0 flex items-center justify-between text-sm">
                    <div>
                      <div className="font-bold text-[#0E1F17]">{item.title}</div>
                      <div className="text-xs text-amber-700 font-semibold">
                        Only {item.stockQuantity ?? 0} left (threshold {item.lowStockThreshold ?? 5})
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        openEditModal(item);
                        setActiveTab('products');
                      }}
                      className="px-3 py-1.5 rounded-lg border border-[#E2E8E4] text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                    >
                      Restock
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: INVENTORY */}
      {activeTab === 'products' && (
        <div className="space-y-5">
          {showProductForm && (
            <form onSubmit={handleSaveProduct} className="bg-white border border-emerald-300 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#0E1F17]">
                  {editingProductId != null ? 'Update Product Listing' : 'Publish New Storefront Item'}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowProductForm(false)}
                  className="text-xs font-semibold text-[#4A5D54] hover:underline cursor-pointer"
                >
                  Close
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">Product Title</label>
                  <input required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Category</label>
                  <input required value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Description</label>
                <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm" />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Price (₹)</label>
                  <input type="number" step="0.01" min="1" required value={price} onChange={(e) => setPrice(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Stock Qty</label>
                  <input type="number" min="0" required value={stockQuantity} onChange={(e) => setStockQuantity(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Low-Stock Alert At</label>
                  <input type="number" min="0" required value={lowStockThreshold} onChange={(e) => setLowStockThreshold(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Carrier Tier</label>
                  <select value={packageTier} onChange={(e) => setPackageTier(e.target.value as PackageTier)} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm bg-white">
                    <option value="BACKPACK">Backpack</option>
                    <option value="TWO_WHEELER_FOOTBOARD">Two-Wheeler</option>
                    <option value="CAR_TRUNK">Car Trunk</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                <div>
                  <label className="block text-xs font-semibold mb-1">Pickup Address</label>
                  <input required value={pickupAddress} onChange={(e) => setPickupAddress(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm" />
                </div>
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2E8E4] bg-[#FAFBF9] text-xs font-semibold cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Upload Product Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadImage(f, 'products', setImageUrl);
                      }}
                    />
                  </label>
                  {imageUrl && <span className="font-mono text-[11px] text-emerald-700 truncate max-w-[180px]">{imageUrl}</span>}
                </div>
              </div>

              <button
                type="submit"
                disabled={savingProduct}
                className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold cursor-pointer"
              >
                {savingProduct ? 'Saving...' : editingProductId != null ? 'Save Product Updates' : 'Publish Product'}
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {products.map((p) => (
              <div key={p.id} className="bg-white border border-[#E2E8E4] rounded-2xl overflow-hidden flex flex-col justify-between">
                <CatalogVisual title={p.title} category={p.category} imageUrl={p.imageUrl} className="h-32 w-full" />
                <div className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-emerald-700">{p.category}</span>
                    <span
                      className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                        p.isAvailable ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {p.isAvailable ? 'Active' : 'Paused'}
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-base text-[#0E1F17]">{p.title}</h3>
                  <div className="flex items-center justify-between text-xs text-[#4A5D54] font-mono">
                    <span>₹{Number(p.price).toFixed(2)}</span>
                    <span className={p.lowStock ? 'text-amber-700 font-bold' : ''}>
                      Stock: {p.stockQuantity ?? 25}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-[#E2E8E4]">
                    <button
                      type="button"
                      onClick={() => openEditModal(p)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8E4] text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleAvailability(p.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8E4] text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                    >
                      {p.isAvailable ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      {p.isAvailable ? 'Hide' : 'Show'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(p.id)}
                      className="ml-auto p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                      aria-label="Delete product"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: STORE ORDERS */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3 items-center">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-[#4A5D54] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={orderQuery}
                onChange={(e) => setOrderQuery(e.target.value)}
                placeholder="Search by Order ID, buyer, or product..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E2E8E4] bg-white text-sm"
              />
            </div>
            <select
              value={orderStatus}
              onChange={(e) => setOrderStatus(e.target.value as OrderStatus | '')}
              className="px-3 py-2 rounded-xl border border-[#E2E8E4] bg-white text-sm"
            >
              <option value="">All Statuses</option>
              <option value="CREATED">CREATED</option>
              <option value="MATCHED">MATCHED</option>
              <option value="PICKED_UP">PICKED_UP</option>
              <option value="IN_TRANSIT">IN_TRANSIT</option>
              <option value="DELIVERED">DELIVERED</option>
              <option value="COMPLETED">COMPLETED</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>
          </div>

          <div className="space-y-3">
            {orders.map((ord) => (
              <div key={ord.id} className="bg-white border border-[#E2E8E4] rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#0E1F17]">Order #{ord.id}</span>
                    <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold">
                      {ord.status}
                    </span>
                    {ord.sellerPrepConfirmed && (
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        Packed &amp; Ready
                      </span>
                    )}
                  </div>
                  <div className="font-display font-bold text-base text-[#0E1F17]">
                    {ord.productTitle} (×{ord.quantity ?? 1})
                  </div>
                  <div className="text-xs text-[#4A5D54]">
                    Buyer: {ord.buyerName} • Commuter: {ord.commuterName || 'Awaiting corridor match'}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono font-bold text-sm text-[#0E1F17] mr-2 tabular-nums">
                    ₹{Number(ord.itemAmount).toFixed(2)}
                  </span>
                  {!ord.sellerPrepConfirmed && ['CREATED', 'MATCHED'].includes(ord.status) && (
                    <button
                      type="button"
                      onClick={() => handleConfirmReady(ord.id)}
                      className="px-3 py-1.5 rounded-lg border border-[#E2E8E4] bg-[#FAFBF9] hover:bg-white text-xs font-semibold cursor-pointer"
                    >
                      Mark Ready
                    </button>
                  )}
                  {['CREATED', 'MATCHED', 'PICKED_UP'].includes(ord.status) && (
                    <button
                      type="button"
                      onClick={() => handleRevealPickupOtp(ord.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>{revealedOtps[ord.id] ? `OTP: ${revealedOtps[ord.id]}` : 'Pickup OTP'}</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: STOREFRONT PROFILE & HOURS */}
      {activeTab === 'storefront' && (
        <form onSubmit={handleSaveStorefront} className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Storefront Name</label>
              <input required value={storeName} onChange={(e) => setStoreName(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Primary Category</label>
              <input value={primaryCategory} onChange={(e) => setPrimaryCategory(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Tagline</label>
              <input value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="Small-batch local goods pinned on MG Road" className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Operating Hours</label>
              <input value={openingHours} onChange={(e) => setOpeningHours(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Storefront Bio</label>
            <textarea rows={2} value={storeDesc} onChange={(e) => setStoreDesc(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-xs font-semibold">Store Address &amp; Map Coordinates</label>
              <input required value={addressLine} onChange={(e) => setAddressLine(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm" />
              <AddressMapPicker
                latitude={storeLat}
                longitude={storeLng}
                onChange={(lat, lng) => {
                  setStoreLat(lat);
                  setStoreLng(lng);
                }}
                height="200px"
              />
            </div>

            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#FAFBF9] border border-[#E2E8E4] space-y-3">
                <div className="flex flex-wrap gap-3">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E8E4] bg-white text-xs font-semibold cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Upload Logo</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadImage(f, 'store-logos', setLogoUrl);
                      }}
                    />
                  </label>
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E8E4] bg-white text-xs font-semibold cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Upload Banner</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadImage(f, 'store-banners', setBannerUrl);
                      }}
                    />
                  </label>
                </div>
                {bannerUrl && (
                  <img src={resolveMediaUrl(bannerUrl) || ''} alt="Banner preview" className="h-20 w-full object-cover rounded-lg border border-[#E2E8E4]" />
                )}
              </div>

              <div className="space-y-2 text-xs">
                <label className="flex items-center gap-2 font-semibold cursor-pointer">
                  <input type="checkbox" checked={isOpen} onChange={(e) => setIsOpen(e.target.checked)} />
                  <span>Storefront Currently Accepting Orders</span>
                </label>
                <label className="flex items-center gap-2 font-semibold cursor-pointer">
                  <input type="checkbox" checked={onHoliday} onChange={(e) => setOnHoliday(e.target.checked)} />
                  <span>Temporary Holiday / Closure Notice</span>
                </label>
                {onHoliday && (
                  <input
                    value={holidayNote}
                    onChange={(e) => setHolidayNote(e.target.value)}
                    placeholder="Reopening notice (e.g., Closed Sunday for inventory)"
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-xs"
                  />
                )}
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={savingStore}
            className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold cursor-pointer"
          >
            {savingStore ? 'Saving Profile...' : 'Save Storefront Settings'}
          </button>
        </form>
      )}
    </div>
  );
};
