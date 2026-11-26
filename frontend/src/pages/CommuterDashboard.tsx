import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../api/client';
import {
  CommuterAnalyticsDto,
  CommuterVehicleDto,
  DeliveryIssueDto,
  MatchedOrderDto,
  OrderDto,
  PackageTier,
  SavedRouteDto,
  TripDto,
} from '../types';
import { useAuth } from '../hooks/useAuth';
import { useWallet } from '../context/WalletContext';
import { OtpVerificationModal } from '../components/OtpVerificationModal';
import {
  Navigation,
  PlusCircle,
  MapPin,
  Clock,
  ShieldCheck,
  ShieldAlert,
  Bike,
  Route,
  AlertTriangle,
  Wallet,
  KeyRound,
  Trash2,
  Play,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

type CommuterTab = 'corridors' | 'deliveries' | 'routes' | 'vehicles';

export const CommuterDashboard: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const { refreshWallet } = useWallet();

  const [activeTab, setActiveTab] = useState<CommuterTab>('corridors');
  const [analytics, setAnalytics] = useState<CommuterAnalyticsDto | null>(null);
  const [trips, setTrips] = useState<TripDto[]>([]);
  const [selectedTrip, setSelectedTrip] = useState<TripDto | null>(null);
  const [matches, setMatches] = useState<MatchedOrderDto[]>([]);
  const [activeDeliveries, setActiveDeliveries] = useState<OrderDto[]>([]);
  const [savedRoutes, setSavedRoutes] = useState<SavedRouteDto[]>([]);
  const [vehicles, setVehicles] = useState<CommuterVehicleDto[]>([]);
  const [issues, setIssues] = useState<DeliveryIssueDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Publish Trip Form
  const [showTripForm, setShowTripForm] = useState(false);
  const [originLat, setOriginLat] = useState(12.9716);
  const [originLng, setOriginLng] = useState(77.5946);
  const [destLat, setDestLat] = useState(12.9352);
  const [destLng, setDestLng] = useState(77.6245);
  const [departureTime, setDepartureTime] = useState(() => new Date(Date.now() + 20 * 60000).toISOString().slice(0, 16));
  const [maxDetourMinutes, setMaxDetourMinutes] = useState(15);
  const [capacityTier, setCapacityTier] = useState<PackageTier>('BACKPACK');

  // Match filters
  const [minBounty, setMinBounty] = useState('');
  const [maxDetourFilter, setMaxDetourFilter] = useState('');

  // Saved Route Form
  const [routeName, setRouteName] = useState('');
  const [originLabel, setOriginLabel] = useState('Indiranagar Metro');
  const [destLabel, setDestLabel] = useState('Koramangala 4th Block');
  const [routeOrigLat, setRouteOrigLat] = useState(12.9784);
  const [routeOrigLng, setRouteOrigLng] = useState(77.6408);
  const [routeDestLat, setRouteDestLat] = useState(12.9352);
  const [routeDestLng, setRouteDestLng] = useState(77.6245);
  const [routeTime, setRouteTime] = useState('09:00');
  const [routeDays, setRouteDays] = useState('MON-FRI');

  // Vehicle Form
  const [vehicleType, setVehicleType] = useState<CommuterVehicleDto['vehicleType']>('TWO_WHEELER');
  const [modelName, setModelName] = useState('');
  const [regNo, setRegNo] = useState('');
  const [vehicleTier, setVehicleTier] = useState<PackageTier>('TWO_WHEELER_FOOTBOARD');
  const [vehicleColor, setVehicleColor] = useState('');

  // Issue Report state
  const [issueOrderId, setIssueOrderId] = useState<number | null>(null);
  const [issueType, setIssueType] = useState('TRAFFIC_DELAY');
  const [issueSeverity, setIssueSeverity] = useState<'LOW' | 'MEDIUM' | 'HIGH'>('MEDIUM');
  const [issueNotes, setIssueNotes] = useState('');

  // OTP Modal
  const [otpModalOrder, setOtpModalOrder] = useState<{ id: number; type: 'PICKUP' | 'DELIVERY' } | null>(null);

  const loadMatches = async (tripId: number) => {
    try {
      const res = await apiClient.get<MatchedOrderDto[]>(`/api/trips/${tripId}/matches`);
      setMatches(Array.isArray(res.data) ? res.data : []);
    } catch {
      setMatches([]);
    }
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [anaRes, tripsRes, ordRes, routeRes, vehRes, issRes] = await Promise.all([
        apiClient.get<CommuterAnalyticsDto>('/api/commuter/analytics'),
        apiClient.get<TripDto[]>('/api/trips/my'),
        apiClient.get<OrderDto[]>('/api/orders/commuter'),
        apiClient.get<SavedRouteDto[]>('/api/commuter/routes'),
        apiClient.get<CommuterVehicleDto[]>('/api/commuter/vehicles'),
        apiClient.get<DeliveryIssueDto[]>('/api/commuter/issues'),
      ]);

      setAnalytics(anaRes.data);
      const myTrips = (Array.isArray(tripsRes.data) ? tripsRes.data : []).sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      setTrips(myTrips);

      const openTrip = myTrips.find((t) => t.status === 'OPEN' || t.status === 'ACTIVE') || myTrips[0] || null;
      setSelectedTrip(openTrip);
      if (openTrip) {
        loadMatches(openTrip.id);
      } else {
        setMatches([]);
      }

      const myOrders = Array.isArray(ordRes.data) ? ordRes.data : [];
      setActiveDeliveries(myOrders.filter((o) => ['MATCHED', 'PICKED_UP', 'IN_TRANSIT'].includes(o.status)));
      setSavedRoutes(Array.isArray(routeRes.data) ? routeRes.data : []);
      setVehicles(Array.isArray(vehRes.data) ? vehRes.data : []);
      setIssues(Array.isArray(issRes.data) ? issRes.data : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handlePublishTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await apiClient.post('/api/trips', {
        originLatitude: originLat,
        originLongitude: originLng,
        destinationLatitude: destLat,
        destinationLongitude: destLng,
        departureTime: new Date(departureTime).toISOString(),
        maxDetourMinutes,
        availableCapacityTier: capacityTier,
      });
      setShowTripForm(false);
      setFeedback({ type: 'success', text: 'Commute trip published and matched against corridor orders.' });
      await Promise.all([loadAll(), refreshUser()]);
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Unable to publish commute trip.' });
    }
  };

  const handleAcceptOrder = async (orderId: number) => {
    if (!selectedTrip) return;
    setFeedback(null);
    try {
      await apiClient.post(`/api/trips/${selectedTrip.id}/accept-order/${orderId}`);
      setFeedback({ type: 'success', text: `Accepted Order #${orderId} onto Trip #${selectedTrip.id}.` });
      await Promise.all([loadAll(), refreshWallet()]);
      setActiveTab('deliveries');
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to accept order.' });
    }
  };

  const handleTripStatus = async (tripId: number, status: 'COMPLETED' | 'CANCELLED') => {
    await apiClient.patch(`/api/trips/${tripId}/status`, null, { params: { status } });
    await loadAll();
  };

  const handleAddSavedRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiClient.post('/api/commuter/routes', {
      routeName,
      originLabel,
      originLatitude: routeOrigLat,
      originLongitude: routeOrigLng,
      destinationLabel: destLabel,
      destinationLatitude: routeDestLat,
      destinationLongitude: routeDestLng,
      preferredDepartureTime: routeTime,
      daysOfWeek: routeDays,
      maxDetourMinutes: 15,
      capacityTier: vehicles.find((v) => v.isPrimary)?.capacityTier || 'BACKPACK',
    });
    setRouteName('');
    setFeedback({ type: 'success', text: 'Saved daily commute route template.' });
    await loadAll();
  };

  const handleLaunchRoute = async (routeId: number) => {
    await apiClient.post(`/api/commuter/routes/${routeId}/publish-trip`);
    setFeedback({ type: 'success', text: 'Live commute trip published from saved corridor!' });
    await loadAll();
    setActiveTab('corridors');
  };

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiClient.post('/api/commuter/vehicles', {
      vehicleType,
      modelName,
      registrationNumber: regNo,
      capacityTier: vehicleTier,
      color: vehicleColor,
      isPrimary: vehicles.length === 0,
    });
    setModelName('');
    setRegNo('');
    setVehicleColor('');
    setFeedback({ type: 'success', text: 'Vehicle registered cleanly.' });
    await Promise.all([loadAll(), refreshUser()]);
  };

  const handleReportIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueOrderId) return;
    await apiClient.post('/api/commuter/issues', {
      orderId: issueOrderId,
      issueType,
      severity: issueSeverity,
      notes: issueNotes,
    });
    setIssueOrderId(null);
    setIssueNotes('');
    setFeedback({ type: 'success', text: 'Delivery issue logged and visible to order participants.' });
    await loadAll();
  };

  const filteredMatches = matches.filter((m) => {
    if (minBounty && Number(m.order.deliveryFee) < Number(minBounty)) return false;
    if (maxDetourFilter && m.estimatedDetourMinutes > Number(maxDetourFilter)) return false;
    return true;
  });

  const trust = analytics?.trustStatus;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-[#E2E8E4] rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
            Commuter Partner Workspace
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0E1F17] mt-1">
            Route Corridors &amp; Escrow Bounties
          </h1>
          <p className="text-sm text-[#4A5D54]">
            Publish regular travel paths, review detour tolerances, and carry neighborhood packages along the way.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowTripForm((v) => !v);
            setActiveTab('corridors');
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" />
          <span>{showTripForm ? 'Close Trip Builder' : 'Publish New Commute Trip'}</span>
        </button>
      </div>

      {/* Stationary Safety Banner */}
      <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-amber-950">
        <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <span>
          <strong>Stationary Handoff Protocol:</strong> Configure routes prior to departure and perform OTP/photo confirmations strictly while safely parked.
        </span>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2E8E4] rounded-2xl p-4 space-y-1">
          <div className="text-xs text-[#4A5D54] flex items-center gap-1">
            <Wallet className="w-3.5 h-3.5 text-emerald-700" />
            <span>Total Bounties Earned</span>
          </div>
          <div className="font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            ₹{Number(analytics?.totalEarnedBounty ?? 0).toFixed(2)}
          </div>
        </div>
        <div className="bg-white border border-[#E2E8E4] rounded-2xl p-4 space-y-1">
          <div className="text-xs text-[#4A5D54]">Pending Escrow Bounties</div>
          <div className="font-mono text-2xl font-bold text-[#0E1F17] tabular-nums">
            ₹{Number(analytics?.pendingEscrowBounty ?? 0).toFixed(2)}
          </div>
        </div>
        <div className="bg-white border border-[#E2E8E4] rounded-2xl p-4 space-y-1">
          <div className="text-xs text-[#4A5D54]">Completed Deliveries</div>
          <div className="font-mono text-2xl font-bold text-[#0E1F17] tabular-nums">
            {analytics?.completedDeliveriesCount ?? 0}
          </div>
        </div>
        <div className="bg-white border border-[#E2E8E4] rounded-2xl p-4 space-y-1">
          <div className="text-xs text-[#4A5D54]">Partner Eligibility</div>
          <div className="text-xs font-bold mt-1 flex items-center gap-1.5">
            {trust?.canAcceptOrders ? (
              <>
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span className="text-emerald-800">
                  {trust.unrestricted ? 'Verified Unrestricted' : `Cap ₹${trust.maxAllowedOrderAmount ?? 500}`}
                </span>
              </>
            ) : (
              <>
                <ShieldAlert className="w-4 h-4 text-rose-600" />
                <span className="text-rose-700">{trust?.restrictionReason || 'Complete KYC to accept orders'}</span>
              </>
            )}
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

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E2E8E4] pb-3">
        {(
          [
            { id: 'corridors', label: `Corridors & Matches (${matches.length})`, icon: Navigation },
            { id: 'deliveries', label: `Active Deliveries (${activeDeliveries.length})`, icon: KeyRound },
            { id: 'routes', label: `Saved Routes (${savedRoutes.length})`, icon: Route },
            { id: 'vehicles', label: `Vehicles & Earnings (${vehicles.length})`, icon: Bike },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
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

      {loading && !analytics && <div className="text-sm text-[#4A5D54]">Loading commuter data...</div>}

      {/* TAB 1: CORRIDORS & MATCHES */}
      {activeTab === 'corridors' && (
        <div className="space-y-6">
          {showTripForm && (
            <form onSubmit={handlePublishTrip} className="bg-white border border-emerald-300 rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#0E1F17]">Publish Ad-Hoc Commute Corridor</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Origin Lat</label>
                  <input type="number" step="0.0001" value={originLat} onChange={(e) => setOriginLat(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm font-mono" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Origin Lng</label>
                  <input type="number" step="0.0001" value={originLng} onChange={(e) => setOriginLng(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm font-mono" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Dest Lat</label>
                  <input type="number" step="0.0001" value={destLat} onChange={(e) => setDestLat(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm font-mono" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Dest Lng</label>
                  <input type="number" step="0.0001" value={destLng} onChange={(e) => setDestLng(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm font-mono" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Departure Time</label>
                  <input type="datetime-local" value={departureTime} onChange={(e) => setDepartureTime(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Max Detour (min)</label>
                  <input type="number" min="5" max="60" value={maxDetourMinutes} onChange={(e) => setMaxDetourMinutes(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Carry Capacity Tier</label>
                  <select value={capacityTier} onChange={(e) => setCapacityTier(e.target.value as PackageTier)} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm bg-white">
                    <option value="BACKPACK">BACKPACK</option>
                    <option value="TWO_WHEELER_FOOTBOARD">TWO_WHEELER_FOOTBOARD</option>
                    <option value="CAR_TRUNK">CAR_TRUNK</option>
                  </select>
                </div>
              </div>
              <button type="submit" className="px-5 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-semibold cursor-pointer">
                Publish Corridor &amp; Match Orders
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 space-y-3">
              <h2 className="font-display text-base font-bold text-[#0E1F17]">My Commute Trips</h2>
              {trips.length === 0 ? (
                <div className="bg-white border border-[#E2E8E4] rounded-2xl p-6 text-xs text-[#4A5D54]">
                  No trips published yet. Use “Publish New Commute Trip” or launch from Saved Routes.
                </div>
              ) : (
                trips.map((trip) => (
                  <div
                    key={trip.id}
                    onClick={() => {
                      setSelectedTrip(trip);
                      loadMatches(trip.id);
                    }}
                    className={`p-4 rounded-2xl border cursor-pointer space-y-2 ${
                      selectedTrip?.id === trip.id
                        ? 'bg-white border-emerald-600 ring-2 ring-emerald-600/15'
                        : 'bg-white border-[#E2E8E4]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-[#0E1F17]">Trip #{trip.id}</span>
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">
                        {trip.status}
                      </span>
                    </div>
                    <div className="text-xs text-[#4A5D54] flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{new Date(trip.departureTime).toLocaleString()}</span>
                    </div>
                    <div className="text-[11px] font-mono text-[#4A5D54]">
                      Tier: {trip.availableCapacityTier} • Max {trip.maxDetourMinutes}m detour
                    </div>
                    {['OPEN', 'ACTIVE'].includes(trip.status) && (
                      <div className="flex gap-2 pt-2 border-t border-[#E2E8E4]/70">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleTripStatus(trip.id, 'COMPLETED');
                          }}
                          className="text-[11px] font-semibold text-emerald-700 hover:underline cursor-pointer"
                        >
                          Mark Complete
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleTripStatus(trip.id, 'CANCELLED');
                          }}
                          className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                        >
                          Cancel Trip
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="lg:col-span-8 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-base font-bold text-[#0E1F17]">
                  Corridor-Matched Orders {selectedTrip ? `(Trip #${selectedTrip.id})` : ''}
                </h2>
                <div className="flex gap-2">
                  <input
                    type="number"
                    placeholder="Min Bounty ₹"
                    value={minBounty}
                    onChange={(e) => setMinBounty(e.target.value)}
                    className="w-32 px-2.5 py-1.5 rounded-lg border border-[#E2E8E4] bg-white text-xs"
                  />
                  <input
                    type="number"
                    placeholder="Max Detour min"
                    value={maxDetourFilter}
                    onChange={(e) => setMaxDetourFilter(e.target.value)}
                    className="w-36 px-2.5 py-1.5 rounded-lg border border-[#E2E8E4] bg-white text-xs"
                  />
                </div>
              </div>

              {filteredMatches.length === 0 ? (
                <div className="bg-white border border-[#E2E8E4] rounded-2xl p-8 text-center text-xs text-[#4A5D54]">
                  No open orders match your corridor tolerances right now.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredMatches.map((m) => (
                    <div key={m.order.id} className="bg-white border border-[#E2E8E4] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#0E1F17]">Order #{m.order.id}</span>
                          <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold">
                            +{m.estimatedDetourMinutes.toFixed(1)} min detour
                          </span>
                          <span className="font-mono text-[11px] text-[#4A5D54]">
                            {m.order.packageTier}
                          </span>
                        </div>
                        <div className="font-display font-bold text-base text-[#0E1F17]">{m.order.productTitle}</div>
                        <div className="text-xs text-[#4A5D54]">
                          Pickup: {m.order.pickupAddress} ({Math.round(m.pickupDistanceMeters)}m off route) → Drop: {m.order.dropAddress} ({Math.round(m.dropDistanceMeters)}m off route)
                        </div>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
                        <div className="font-mono text-lg font-bold text-emerald-700 tabular-nums">
                          +₹{Number(m.order.deliveryFee).toFixed(2)}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAcceptOrder(m.order.id)}
                          className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                        >
                          Accept &amp; Claim
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ACTIVE DELIVERIES */}
      {activeTab === 'deliveries' && (
        <div className="space-y-4">
          {activeDeliveries.length === 0 ? (
            <div className="bg-white border border-[#E2E8E4] rounded-2xl p-10 text-center text-sm text-[#4A5D54]">
              No active deliveries claimed yet. Accept matched orders from your Commute Corridors tab.
            </div>
          ) : (
            activeDeliveries.map((ord) => (
              <div key={ord.id} className="bg-white border border-[#E2E8E4] rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#0E1F17]">Order #{ord.id}</span>
                    <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold">
                      {ord.status}
                    </span>
                  </div>
                  <div className="font-display font-bold text-base text-[#0E1F17]">{ord.productTitle}</div>
                  <div className="text-xs text-[#4A5D54]">
                    Store: {ord.pickupAddress} → Buyer Drop: {ord.dropAddress}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {ord.status === 'MATCHED' && (
                    <button
                      type="button"
                      onClick={() => setOtpModalOrder({ id: ord.id, type: 'PICKUP' })}
                      className="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold cursor-pointer"
                    >
                      Verify Pickup OTP
                    </button>
                  )}
                  {['PICKED_UP', 'IN_TRANSIT'].includes(ord.status) && (
                    <button
                      type="button"
                      onClick={() => setOtpModalOrder({ id: ord.id, type: 'DELIVERY' })}
                      className="px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      Verify Doorstep OTP
                    </button>
                  )}
                  <Link
                    to={`/tracking/${ord.id}`}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-[#E2E8E4] text-xs font-semibold text-[#0E1F17]"
                  >
                    <MapPin className="w-3.5 h-3.5 text-emerald-700" /> Live Map &amp; Chat
                  </Link>
                  <button
                    type="button"
                    onClick={() => setIssueOrderId(ord.id)}
                    className="px-3 py-2 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 text-xs font-semibold cursor-pointer"
                  >
                    Log Delay / Issue
                  </button>
                </div>
              </div>
            ))
          )}

          {issueOrderId != null && (
            <form onSubmit={handleReportIssue} className="bg-white border border-amber-300 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-base text-[#0E1F17]">
                  Log Issue for Order #{issueOrderId}
                </h3>
                <button type="button" onClick={() => setIssueOrderId(null)} className="text-xs font-semibold text-[#4A5D54] cursor-pointer">
                  <XCircle className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select value={issueType} onChange={(e) => setIssueType(e.target.value)} className="px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm bg-white">
                  <option value="TRAFFIC_DELAY">Severe Traffic / Corridor Delay</option>
                  <option value="STORE_CLOSED">Storefront Counter Closed</option>
                  <option value="RECIPIENT_UNREACHABLE">Recipient Unreachable at Drop</option>
                  <option value="PACKAGE_CONCERN">Package Seal / Size Mismatch</option>
                </select>
                <select value={issueSeverity} onChange={(e) => setIssueSeverity(e.target.value as any)} className="px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm bg-white">
                  <option value="LOW">LOW Severity</option>
                  <option value="MEDIUM">MEDIUM Severity</option>
                  <option value="HIGH">HIGH Severity</option>
                </select>
              </div>
              <textarea
                rows={2}
                required
                placeholder="Describe current situation cleanly for buyer & support visibility..."
                value={issueNotes}
                onChange={(e) => setIssueNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm"
              />
              <button type="submit" className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold cursor-pointer">
                Submit Issue Log
              </button>
            </form>
          )}
        </div>
      )}

      {/* TAB 3: SAVED COMMUTE ROUTES */}
      {activeTab === 'routes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleAddSavedRoute} className="lg:col-span-5 bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0E1F17]">Save Regular Commute Corridor</h2>
            <input required placeholder="Corridor Name (e.g., Morning Office Commute)" value={routeName} onChange={(e) => setRouteName(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm" />
            <div className="grid grid-cols-2 gap-3">
              <input required placeholder="Origin Label" value={originLabel} onChange={(e) => setOriginLabel(e.target.value)} className="px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm" />
              <input required placeholder="Dest Label" value={destLabel} onChange={(e) => setDestLabel(e.target.value)} className="px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <input type="number" step="0.0001" value={routeOrigLat} onChange={(e) => setRouteOrigLat(Number(e.target.value))} className="px-3 py-2 rounded-lg border border-[#E2E8E4] font-mono" />
              <input type="number" step="0.0001" value={routeOrigLng} onChange={(e) => setRouteOrigLng(Number(e.target.value))} className="px-3 py-2 rounded-lg border border-[#E2E8E4] font-mono" />
              <input type="number" step="0.0001" value={routeDestLat} onChange={(e) => setRouteDestLat(Number(e.target.value))} className="px-3 py-2 rounded-lg border border-[#E2E8E4] font-mono" />
              <input type="number" step="0.0001" value={routeDestLng} onChange={(e) => setRouteDestLng(Number(e.target.value))} className="px-3 py-2 rounded-lg border border-[#E2E8E4] font-mono" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input value={routeTime} onChange={(e) => setRouteTime(e.target.value)} placeholder="09:00" className="px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm" />
              <input value={routeDays} onChange={(e) => setRouteDays(e.target.value)} placeholder="MON-FRI" className="px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm" />
            </div>
            <button type="submit" className="w-full px-4 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-semibold cursor-pointer">
              Save Corridor Template
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {savedRoutes.length === 0 ? (
              <div className="bg-white border border-[#E2E8E4] rounded-2xl p-8 text-center text-sm text-[#4A5D54]">
                No saved commute routes yet.
              </div>
            ) : (
              savedRoutes.map((rt) => (
                <div key={rt.id} className="bg-white border border-[#E2E8E4] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="font-display font-bold text-base text-[#0E1F17]">{rt.routeName}</div>
                    <div className="text-xs text-[#4A5D54]">
                      {rt.originLabel} → {rt.destinationLabel}
                    </div>
                    <div className="font-mono text-[11px] text-[#4A5D54]">
                      {rt.daysOfWeek} @ {rt.preferredDepartureTime} • {rt.capacityTier}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleLaunchRoute(rt.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Go Live Now</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiClient.delete(`/api/commuter/routes/${rt.id}`);
                        await loadAll();
                      }}
                      className="p-2 text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 4: VEHICLES & EARNINGS HISTORY */}
      {activeTab === 'vehicles' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-5">
            <form onSubmit={handleAddVehicle} className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-3">
              <h2 className="font-display text-lg font-bold text-[#0E1F17]">Register Carry Vehicle</h2>
              <select value={vehicleType} onChange={(e) => setVehicleType(e.target.value as any)} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm bg-white">
                <option value="WALK_TRANSIT">Metro / Walk Transit</option>
                <option value="BICYCLE">Bicycle</option>
                <option value="TWO_WHEELER">Two-Wheeler / Scooter</option>
                <option value="CAR">Car / Hatchback</option>
              </select>
              <input required placeholder="Model (e.g., Honda Activa 6G / Metro)" value={modelName} onChange={(e) => setModelName(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm" />
              <div className="grid grid-cols-2 gap-3">
                <input placeholder="Reg Plate (optional)" value={regNo} onChange={(e) => setRegNo(e.target.value)} className="px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm" />
                <input placeholder="Color" value={vehicleColor} onChange={(e) => setVehicleColor(e.target.value)} className="px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm" />
              </div>
              <select value={vehicleTier} onChange={(e) => setVehicleTier(e.target.value as PackageTier)} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm bg-white">
                <option value="BACKPACK">BACKPACK</option>
                <option value="TWO_WHEELER_FOOTBOARD">TWO_WHEELER_FOOTBOARD</option>
                <option value="CAR_TRUNK">CAR_TRUNK</option>
              </select>
              <button type="submit" className="w-full px-4 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-semibold cursor-pointer">
                Save Vehicle
              </button>
            </form>

            <div className="space-y-2.5">
              {vehicles.map((v) => (
                <div key={v.id} className="bg-white border border-[#E2E8E4] rounded-xl p-4 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-sm text-[#0E1F17]">
                      {v.modelName} {v.isPrimary ? '(Primary)' : ''}
                    </div>
                    <div className="font-mono text-[11px] text-[#4A5D54]">
                      {v.vehicleType} • {v.capacityTier} {v.registrationNumber ? `• ${v.registrationNumber}` : ''}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {!v.isPrimary && (
                      <button
                        type="button"
                        onClick={async () => {
                          await apiClient.patch(`/api/commuter/vehicles/${v.id}/primary`);
                          await loadAll();
                        }}
                        className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                      >
                        Primary
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        await apiClient.delete(`/api/commuter/vehicles/${v.id}`);
                        await loadAll();
                      }}
                      className="text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-3">
              <h2 className="font-display text-lg font-bold text-[#0E1F17]">Completed Delivery Payout History</h2>
              {!analytics?.recentCompletedDeliveries?.length ? (
                <p className="text-sm text-[#4A5D54]">No completed commuter payouts recorded yet.</p>
              ) : (
                <div className="divide-y divide-[#E2E8E4]/70">
                  {analytics.recentCompletedDeliveries.map((o) => (
                    <div key={o.id} className="py-3 first:pt-0 flex items-center justify-between text-sm">
                      <div>
                        <div className="font-bold text-[#0E1F17]">Order #{o.id} — {o.productTitle}</div>
                        <div className="text-xs text-[#4A5D54]">{o.pickupAddress} → {o.dropAddress}</div>
                      </div>
                      <div className="font-mono font-bold text-emerald-700 tabular-nums">
                        +₹{Number(o.deliveryFee).toFixed(2)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {issues.length > 0 && (
              <div className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-3">
                <h2 className="font-display text-base font-bold text-[#0E1F17]">Logged Delivery Issues</h2>
                {issues.map((i) => (
                  <div key={i.id} className="text-xs text-[#4A5D54] flex justify-between border-b border-[#E2E8E4]/60 pb-2">
                    <span>
                      <strong>Order #{i.orderId} [{i.issueType}]</strong>: {i.notes}
                    </span>
                    <span className="font-mono font-semibold">{i.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {otpModalOrder && (
        <OtpVerificationModal
          isOpen={true}
          orderId={otpModalOrder.id}
          otpType={otpModalOrder.type}
          onClose={() => setOtpModalOrder(null)}
          onSuccess={() => {
            setOtpModalOrder(null);
            loadAll();
            refreshWallet();
          }}
        />
      )}
    </div>
  );
};
