import React, { useState, useEffect } from 'react';
import { apiClient } from '../api/client';
import { TripDto, MatchedOrderDto, PackageTier, OrderDto } from '../types';
import { useAuth } from '../hooks/useAuth';
import { useWallet } from '../context/WalletContext';
import {
  Navigation,
  PlusCircle,
  MapPin,
  Clock,
  ShieldAlert,
  ShieldCheck,
  CheckCircle,
  AlertCircle,
  RotateCcw,
  Bike,
  Sparkles,
  ArrowRight,
  TrendingUp,
  ExternalLink,
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const CommuterDashboard: React.FC = () => {
  const { user } = useAuth();
  const { refreshWallet } = useWallet();

  const [activeTrips, setActiveTrips] = useState<TripDto[]>([]);
  const [selectedTrip, setSelectedTrip] = useState<TripDto | null>(null);
  const [matchedOrders, setMatchedOrders] = useState<MatchedOrderDto[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingMatches, setLoadingMatches] = useState<boolean>(false);
  const [showTripForm, setShowTripForm] = useState<boolean>(false);

  // Publish Trip state
  const [originLat, setOriginLat] = useState<number>(12.9716);
  const [originLng, setOriginLng] = useState<number>(77.5946);
  const [destLat, setDestLat] = useState<number>(12.9352);
  const [destLng, setDestLng] = useState<number>(77.6245);
  const [departureTime, setDepartureTime] = useState<string>(
    new Date(Date.now() + 15 * 60000).toISOString().slice(0, 16)
  );
  const [maxDetourMinutes, setMaxDetourMinutes] = useState<number>(15);
  const [availableCapacityTier, setAvailableCapacityTier] = useState<PackageTier>('BACKPACK');

  const [submittingTrip, setSubmittingTrip] = useState<boolean>(false);
  const [acceptingOrderId, setAcceptingOrderId] = useState<number | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchTrips = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get<TripDto[]>('/api/trips/active');
      const myTrips = res.data.filter((t) => t.commuterId === user?.id);
      setActiveTrips(myTrips);

      if (myTrips.length > 0) {
        const current = selectedTrip && myTrips.some((t) => t.id === selectedTrip.id) ? selectedTrip : myTrips[0];
        setSelectedTrip(current);
        loadMatches(current.id);
      } else {
        setSelectedTrip(null);
        setMatchedOrders([]);
      }
    } catch (err) {
      console.error('Failed to load commuter trips:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadMatches = async (tripId: number) => {
    try {
      setLoadingMatches(true);
      const res = await apiClient.get<MatchedOrderDto[]>(`/api/trips/${tripId}/matches`);
      setMatchedOrders(res.data);
    } catch (err) {
      console.error('Failed to load trip matches:', err);
    } finally {
      setLoadingMatches(false);
    }
  };

  useEffect(() => {
    fetchTrips();
  }, [user?.id]);

  const handlePublishTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingTrip(true);
    setMessage(null);

    try {
      const depIso = new Date(departureTime).toISOString();
      const res = await apiClient.post<TripDto>('/api/trips', {
        originLatitude: originLat,
        originLongitude: originLng,
        destinationLatitude: destLat,
        destinationLongitude: destLng,
        departureTime: depIso,
        maxDetourMinutes,
        availableCapacityTier,
      });

      setMessage({ type: 'success', text: 'Commute route published! Spatial corridor active.' });
      setShowTripForm(false);
      await fetchTrips();
      setSelectedTrip(res.data);
      loadMatches(res.data.id);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to publish route.' });
    } finally {
      setSubmittingTrip(false);
    }
  };

  const handleAcceptOrder = async (orderId: number) => {
    if (!selectedTrip) return;
    setAcceptingOrderId(orderId);
    setMessage(null);

    try {
      await apiClient.post(`/api/trips/${selectedTrip.id}/accept-order/${orderId}`);
      setMessage({ type: 'success', text: `Order #${orderId} accepted! Head to pickup location.` });
      await Promise.all([fetchTrips(), refreshWallet()]);
      if (selectedTrip) loadMatches(selectedTrip.id);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to accept order.' });
    } finally {
      setAcceptingOrderId(null);
    }
  };

  const canAccept = user?.kycStatus === 'VERIFIED';

  const popularCorridors = [
    {
      name: 'Indiranagar ↔ HSR Layout',
      desc: 'Via 100ft Rd & Intermediate Ring Rd',
      originLat: 12.9784,
      originLng: 77.6408,
      destLat: 12.9116,
      destLng: 77.6389,
    },
    {
      name: 'Koramangala ↔ Whitefield',
      desc: 'Via Marathahalli & Old Airport Rd',
      originLat: 12.9352,
      originLng: 77.6245,
      destLat: 12.9866,
      destLng: 77.7381,
    },
    {
      name: 'HSR Layout ↔ Bellandur EcoSpace',
      desc: 'Via Outer Ring Rd (ORR Corridor)',
      originLat: 12.9116,
      originLng: 77.6389,
      destLat: 12.9255,
      destLng: 77.6841,
    },
    {
      name: 'Malleshwaram ↔ MG Road / CBD',
      desc: 'Via Sankey Rd & Central Business District',
      originLat: 13.0031,
      originLng: 77.5643,
      destLat: 12.9754,
      destLng: 77.6066,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-purple-700 via-indigo-700 to-slate-900 rounded-3xl p-8 text-white shadow-lg shadow-purple-700/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight">Earn extra cash on your everyday ride</h1>
          <p className="text-purple-100 text-sm mt-1 max-w-xl">
            Going to work, heading home, or running errands? Drop off a package along your route with just a 2 to 5-minute detour and earn instant rewards.
          </p>
        </div>

        <button
          onClick={() => setShowTripForm(!showTripForm)}
          className="px-5 py-3 bg-purple-500 hover:bg-purple-600 active:bg-purple-700 text-white font-bold text-sm rounded-2xl shadow-lg shadow-purple-500/25 flex items-center gap-2 transition-all cursor-pointer"
        >
          <PlusCircle className="w-5 h-5" />
          <span>{showTripForm ? 'Hide Route Form' : 'Publish My Commute'}</span>
        </button>
      </div>

      {/* KYC Warning Banner if Unverified */}
      {!canAccept && (
        <div className="p-4 bg-amber-50 border border-amber-300 text-amber-900 rounded-2xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShieldAlert className="w-6 h-6 text-amber-600 shrink-0" />
            <div>
              <div className="text-sm font-bold">Quick Identity Check Required to Accept Orders</div>
              <div className="text-xs text-amber-700">
                To keep neighborhood deliveries safe, commuters must verify their identity. Click "Verify ID" in the top navbar for instant 1-click demo approval!
              </div>
            </div>
          </div>
        </div>
      )}

      {message && (
        <div
          className={`p-4 rounded-2xl text-sm flex items-center gap-3 ${
            message.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* Commute Route Publisher Form */}
      {showTripForm && (
        <div className="bg-white rounded-3xl p-6 shadow-md border border-purple-200 animate-in fade-in duration-200">
          <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-100">
            <Bike className="w-5 h-5 text-purple-600" />
            <h2 className="text-lg font-bold text-slate-900">Set Up Your Travel Route</h2>
          </div>

          {/* Quick Corridor Selection */}
          <div className="mb-4">
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Popular City Commute Corridors (Click to Auto-fill)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {popularCorridors.map((corridor) => (
                <button
                  key={corridor.name}
                  type="button"
                  onClick={() => {
                    setOriginLat(corridor.originLat);
                    setOriginLng(corridor.originLng);
                    setDestLat(corridor.destLat);
                    setDestLng(corridor.destLng);
                  }}
                  className="text-left p-3 bg-purple-50/60 hover:bg-purple-100/80 border border-purple-200 rounded-xl transition-all cursor-pointer"
                >
                  <div className="text-xs font-bold text-purple-950">{corridor.name}</div>
                  <div className="text-[11px] text-purple-700">{corridor.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handlePublishTrip} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Origin Coordinates */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-purple-600" /> Start Point (Origin)
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] text-slate-500 font-medium">Latitude</label>
                    <input
                      type="number"
                      step="any"
                      required
                      value={originLat}
                      onChange={(e) => setOriginLat(parseFloat(e.target.value))}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500 font-medium">Longitude</label>
                    <input
                      type="number"
                      step="any"
                      required
                      value={originLng}
                      onChange={(e) => setOriginLng(parseFloat(e.target.value))}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Destination Coordinates */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-emerald-600" /> End Point (Destination)
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] text-slate-500 font-medium">Latitude</label>
                    <input
                      type="number"
                      step="any"
                      required
                      value={destLat}
                      onChange={(e) => setDestLat(parseFloat(e.target.value))}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500 font-medium">Longitude</label>
                    <input
                      type="number"
                      step="any"
                      required
                      value={destLng}
                      onChange={(e) => setDestLng(parseFloat(e.target.value))}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Departure Time</label>
                <input
                  type="datetime-local"
                  required
                  value={departureTime}
                  onChange={(e) => setDepartureTime(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Max Detour (Minutes)</label>
                <input
                  type="number"
                  min="5"
                  max="60"
                  value={maxDetourMinutes}
                  onChange={(e) => setMaxDetourMinutes(parseInt(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Vehicle Capacity Tier</label>
                <select
                  value={availableCapacityTier}
                  onChange={(e) => setAvailableCapacityTier(e.target.value as PackageTier)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                >
                  <option value="BACKPACK">Backpack (Two-Wheeler / Bike)</option>
                  <option value="TWO_WHEELER_FOOTBOARD">Two-Wheeler Footboard</option>
                  <option value="CAR_TRUNK">Car Trunk</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => setShowTripForm(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingTrip}
                className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-50"
              >
                {submittingTrip ? 'Calculating Corridor...' : 'Publish Commute Path'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Active Trips Selector */}
      <section className="bg-white rounded-3xl p-6 shadow-xs border border-slate-200">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Navigation className="w-5 h-5 text-purple-600" />
            <h2 className="text-lg font-bold text-slate-900">Your Active Commute Routes</h2>
          </div>
          <button
            onClick={fetchTrips}
            className="text-xs text-slate-500 hover:text-purple-600 flex items-center gap-1 font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>

        {activeTrips.length === 0 ? (
          <div className="text-center py-10 bg-slate-50 rounded-2xl border border-slate-100 text-slate-400 text-sm">
            No active routes. Publish a new commute route above to start matching orders!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {activeTrips.map((trip) => {
              const isSelected = selectedTrip?.id === trip.id;
              return (
                <div
                  key={trip.id}
                  onClick={() => {
                    setSelectedTrip(trip);
                    loadMatches(trip.id);
                  }}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-purple-50/70 border-purple-400 shadow-sm'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-bold text-purple-800">Trip #{trip.id}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      {trip.status}
                    </span>
                  </div>

                  <div className="text-xs text-slate-600 space-y-1">
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                      <span>{new Date(trip.departureTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Detour max: {trip.maxDetourMinutes}m • Tier: {trip.availableCapacityTier}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Matched Orders in Corridor Section */}
      {selectedTrip && (
        <section className="bg-white rounded-3xl p-6 shadow-xs border border-slate-200">
          <div className="flex items-center justify-between mb-5">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500" />
                <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
                  Packages Waiting Along Your Route
                </h2>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Local shops within your corridor requiring a detour of ≤ {selectedTrip.maxDetourMinutes} minutes.
              </p>
            </div>
            <button
              onClick={() => loadMatches(selectedTrip.id)}
              className="text-xs text-slate-500 hover:text-purple-600 flex items-center gap-1 font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Check for New Packages
            </button>
          </div>

          {loadingMatches ? (
            <div className="text-center py-10 text-sm text-slate-400">Scanning route for available packages...</div>
          ) : matchedOrders.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 rounded-2xl border border-slate-100 text-slate-400 text-sm">
              No packages waiting on this exact corridor right now. Try expanding your detour tolerance or check back in a few minutes!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {matchedOrders.map((match) => {
                const ord = match.order;
                const fee = Number(ord.deliveryFee ?? 0);
                return (
                  <div
                    key={ord.id}
                    className="p-5 rounded-2xl border border-slate-200 hover:border-purple-300 bg-white transition-all shadow-xs flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <span className="text-xs font-bold text-slate-900">{ord.productTitle || `Order #${ord.id}`}</span>
                        <span className="text-sm font-black text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                          +₹{fee.toFixed(2)} Cash Reward
                        </span>
                      </div>

                      <div className="space-y-1.5 text-xs text-slate-600 my-3">
                        <div className="flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-semibold text-slate-700">Collect from:</span> {ord.pickupAddress}
                            <span className="text-slate-400 ml-1">({Math.round(match.pickupDistanceMeters ?? 0)}m from your route)</span>
                          </div>
                        </div>
                        <div className="flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-semibold text-slate-700">Deliver to:</span> {ord.dropAddress}
                            <span className="text-slate-400 ml-1">({Math.round(match.dropDistanceMeters ?? 0)}m from your route)</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 text-xs font-semibold text-slate-500 bg-slate-50 p-2.5 rounded-xl border border-slate-100 mb-4">
                        <div className="flex items-center gap-1 text-purple-700">
                          <Clock className="w-3.5 h-3.5" />
                          <span>Detour: ~{Math.round(match.estimatedDetourMinutes ?? 0)} mins</span>
                        </div>
                        <div>Vehicle: {(ord.packageTier || 'BACKPACK').toLowerCase().replace(/_/g, ' ')}</div>
                        <div>Order Value: ₹{ord.itemAmount}</div>
                      </div>
                    </div>

                    <button
                      disabled={!canAccept || acceptingOrderId === ord.id}
                      onClick={() => handleAcceptOrder(ord.id)}
                      className="w-full py-2.5 px-4 bg-purple-600 hover:bg-purple-700 active:bg-purple-800 text-white font-bold text-xs rounded-xl shadow-md shadow-purple-600/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                    >
                      {acceptingOrderId === ord.id
                        ? 'Confirming Delivery...'
                        : canAccept
                        ? `Accept Delivery (+₹${fee.toFixed(2)})`
                        : 'Verify Identity to Accept'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
