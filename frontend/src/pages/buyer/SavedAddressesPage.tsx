import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../api/client';
import { SavedAddressDto } from '../../types';
import { MainLayout } from '../../layouts/MainLayout';
import { AddressMapPicker } from '../../components/AddressMapPicker';
import { useAuth } from '../../hooks/useAuth';
import { MapPin, Plus, CheckCircle2, Trash2, Edit2, ArrowLeft } from 'lucide-react';

export const SavedAddressesPage: React.FC = () => {
  const { user } = useAuth();
  const [addresses, setAddresses] = useState<SavedAddressDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [label, setLabel] = useState('Home');
  const [recipientName, setRecipientName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState('9876543210');
  const [addressLine, setAddressLine] = useState('');
  const [landmark, setLandmark] = useState('');
  const [latitude, setLatitude] = useState(12.9719);
  const [longitude, setLongitude] = useState(77.6412);
  const [isDefault, setIsDefault] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAddresses = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get<SavedAddressDto[]>('/api/addresses');
      setAddresses(Array.isArray(res.data) ? res.data : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAddresses();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setLabel('Home');
    setRecipientName(user?.fullName || '');
    setPhone('9876543210');
    setAddressLine('');
    setLandmark('');
    setLatitude(12.9719);
    setLongitude(77.6412);
    setIsDefault(addresses.length === 0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = {
        label,
        recipientName,
        phone,
        addressLine,
        landmark,
        latitude,
        longitude,
        isDefault,
      };
      if (editingId != null) {
        await apiClient.put(`/api/addresses/${editingId}`, payload);
      } else {
        await apiClient.post('/api/addresses', payload);
      }
      resetForm();
      await loadAddresses();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to save delivery address.');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (addr: SavedAddressDto) => {
    setEditingId(addr.id);
    setLabel(addr.label);
    setRecipientName(addr.recipientName);
    setPhone(addr.phone);
    setAddressLine(addr.addressLine);
    setLandmark(addr.landmark || '');
    setLatitude(addr.latitude);
    setLongitude(addr.longitude);
    setIsDefault(addr.isDefault);
  };

  const handleSetDefault = async (id: number) => {
    await apiClient.patch(`/api/addresses/${id}/default`);
    await loadAddresses();
  };

  const handleDelete = async (id: number) => {
    await apiClient.delete(`/api/addresses/${id}`);
    await loadAddresses();
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <Link to="/marketplace" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A5D54] hover:text-[#0E1F17] mb-2">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Marketplace</span>
          </Link>
          <h1 className="font-display text-2xl font-bold text-[#0E1F17]">
            Saved Delivery Addresses
          </h1>
          <p className="text-sm text-[#4A5D54]">
            Click anywhere on the map to pin exact WGS 84 doorstep coordinates for faster multi-seller checkout.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Address Form + Interactive Map Picker */}
          <form onSubmit={handleSubmit} className="lg:col-span-6 bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0E1F17]">
                {editingId != null ? 'Update Saved Address' : 'Add Delivery Address'}
              </h2>
              {editingId != null && (
                <button type="button" onClick={resetForm} className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer">
                  Cancel Edit
                </button>
              )}
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#0E1F17] mb-1">Label</label>
                <input
                  type="text"
                  required
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="Home / Office"
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0E1F17] mb-1">Recipient Name</label>
                <input
                  type="text"
                  required
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#0E1F17] mb-1">Contact Phone</label>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0E1F17] mb-1">Landmark (optional)</label>
                <input
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="Near Metro Pillar 42"
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0E1F17] mb-1">Street Address</label>
              <input
                type="text"
                required
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                placeholder="100ft Road, Indiranagar, Bengaluru"
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#0E1F17]">Tap Map to Set Doorstep Pin</span>
                <span className="font-mono text-[#4A5D54] tabular-nums">
                  {latitude.toFixed(4)}, {longitude.toFixed(4)}
                </span>
              </div>
              <AddressMapPicker
                latitude={latitude}
                longitude={longitude}
                onChange={(lat, lng) => {
                  setLatitude(lat);
                  setLongitude(lng);
                }}
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-[#0E1F17] cursor-pointer">
              <input
                type="checkbox"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
              />
              <span>Set as default delivery address</span>
            </label>

            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{saving ? 'Saving...' : editingId != null ? 'Save Address Changes' : 'Save Delivery Address'}</span>
            </button>
          </form>

          {/* Saved Address List */}
          <div className="lg:col-span-6 space-y-4">
            {loading ? (
              <div className="text-sm text-[#4A5D54]">Loading saved addresses...</div>
            ) : addresses.length === 0 ? (
              <div className="bg-white border border-[#E2E8E4] rounded-2xl p-8 text-center text-sm text-[#4A5D54]">
                No saved addresses yet. Add your first doorstep pin on the left.
              </div>
            ) : (
              addresses.map((addr) => (
                <div
                  key={addr.id}
                  className={`bg-white border rounded-2xl p-5 space-y-3 ${
                    addr.isDefault ? 'border-emerald-600 ring-1 ring-emerald-600/15' : 'border-[#E2E8E4]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-emerald-700" />
                      <span className="font-display font-bold text-base text-[#0E1F17]">{addr.label}</span>
                      {addr.isDefault && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-800">
                          <CheckCircle2 className="w-3 h-3" /> Default
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleEdit(addr)}
                        className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 cursor-pointer"
                        aria-label="Edit address"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(addr.id)}
                        className="p-1.5 rounded-lg hover:bg-rose-50 text-slate-500 hover:text-rose-600 cursor-pointer"
                        aria-label="Delete address"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="text-sm text-[#0E1F17] font-medium">
                    {addr.recipientName} • <span className="font-mono text-xs">{addr.phone}</span>
                  </div>
                  <p className="text-xs text-[#4A5D54]">
                    {addr.addressLine}
                    {addr.landmark ? ` (${addr.landmark})` : ''}
                  </p>
                  <div className="flex items-center justify-between pt-2 border-t border-[#E2E8E4]/70 text-[11px] text-[#4A5D54]">
                    <span className="font-mono tabular-nums">
                      {addr.latitude.toFixed(4)}, {addr.longitude.toFixed(4)}
                    </span>
                    {!addr.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleSetDefault(addr.id)}
                        className="font-semibold text-emerald-700 hover:underline cursor-pointer"
                      >
                        Make Default
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </MainLayout>
  );
};
