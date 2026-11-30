import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../api/client';
import { useAuth } from '../hooks/useAuth';
import { useWallet } from '../context/WalletContext';
import { OtpVerificationModal } from '../components/OtpVerificationModal';
import { MapLocationPicker } from '../components/MapLocationPicker';
import { previewCommuteRoute } from '../services/geocodingService';
import { Navigation, PlusCircle, MapPin, Clock, ShieldCheck, ShieldAlert, Bike, Route, AlertTriangle, Wallet, KeyRound, Trash2, Play, CheckCircle2, XCircle, Loader2, } from 'lucide-react';
export const CommuterDashboard = () => {
    const { user, refreshUser } = useAuth();
    const { refreshWallet } = useWallet();
    const [activeTab, setActiveTab] = useState('corridors');
    const [analytics, setAnalytics] = useState(null);
    const [trips, setTrips] = useState([]);
    const [selectedTrip, setSelectedTrip] = useState(null);
    const [matches, setMatches] = useState([]);
    const [activeDeliveries, setActiveDeliveries] = useState([]);
    const [savedRoutes, setSavedRoutes] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [issues, setIssues] = useState([]);
    const [loading, setLoading] = useState(true);
    const [feedback, setFeedback] = useState(null);
    // Publish Trip Form (interactive map-first state — no manual lat/lng inputs)
    const [showTripForm, setShowTripForm] = useState(false);
    const [tripOrigin, setTripOrigin] = useState(null);
    const [tripDestination, setTripDestination] = useState(null);
    const [routePreview, setRoutePreview] = useState(null);
    const [routePreviewLoading, setRoutePreviewLoading] = useState(false);
    const [routePreviewError, setRoutePreviewError] = useState(null);
    const [requireVerifiedRoute, setRequireVerifiedRoute] = useState(false);
    const [publishingTrip, setPublishingTrip] = useState(false);
    const [departureTime, setDepartureTime] = useState(() => new Date(Date.now() + 20 * 60000).toISOString().slice(0, 16));
    const [maxDetourMinutes, setMaxDetourMinutes] = useState(15);
    const [capacityTier, setCapacityTier] = useState('BACKPACK');
    // Match filters
    const [minBounty, setMinBounty] = useState('');
    const [maxDetourFilter, setMaxDetourFilter] = useState('');
    // Saved Route Form (interactive map-picked origin/destination)
    const [routeName, setRouteName] = useState('');
    const [savedOrigin, setSavedOrigin] = useState({
        address: 'Indiranagar Metro Station, Bengaluru',
        latitude: 12.9784,
        longitude: 77.6408,
    });
    const [savedDestination, setSavedDestination] = useState({
        address: 'Koramangala 4th Block, Bengaluru',
        latitude: 12.9352,
        longitude: 77.6245,
    });
    const [savedPreview, setSavedPreview] = useState(null);
    const [savedPreviewError, setSavedPreviewError] = useState(null);
    const [routeTime, setRouteTime] = useState('09:00');
    const [routeDays, setRouteDays] = useState('MON-FRI');
    // Vehicle Form
    const [vehicleType, setVehicleType] = useState('TWO_WHEELER');
    const [modelName, setModelName] = useState('');
    const [regNo, setRegNo] = useState('');
    const [vehicleTier, setVehicleTier] = useState('TWO_WHEELER_FOOTBOARD');
    const [vehicleColor, setVehicleColor] = useState('');
    // Issue Report state
    const [issueOrderId, setIssueOrderId] = useState(null);
    const [issueType, setIssueType] = useState('TRAFFIC_DELAY');
    const [issueSeverity, setIssueSeverity] = useState('MEDIUM');
    const [issueNotes, setIssueNotes] = useState('');
    // OTP Modal
    const [otpModalOrder, setOtpModalOrder] = useState(null);
    const loadMatches = async (tripId) => {
        try {
            const res = await apiClient.get(`/api/trips/${tripId}/matches`);
            setMatches(Array.isArray(res.data) ? res.data : []);
        }
        catch {
            setMatches([]);
        }
    };
    const loadAll = useCallback(async () => {
        setLoading(true);
        try {
            const [anaRes, tripsRes, ordRes, routeRes, vehRes, issRes] = await Promise.all([
                apiClient.get('/api/commuter/analytics'),
                apiClient.get('/api/trips/my'),
                apiClient.get('/api/orders/commuter'),
                apiClient.get('/api/commuter/routes'),
                apiClient.get('/api/commuter/vehicles'),
                apiClient.get('/api/commuter/issues'),
            ]);
            setAnalytics(anaRes.data);
            const myTrips = (Array.isArray(tripsRes.data) ? tripsRes.data : []).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
            setTrips(myTrips);
            const openTrip = myTrips.find((t) => t.status === 'OPEN' || t.status === 'ACTIVE') || myTrips[0] || null;
            setSelectedTrip(openTrip);
            if (openTrip) {
                loadMatches(openTrip.id);
            }
            else {
                setMatches([]);
            }
            const myOrders = Array.isArray(ordRes.data) ? ordRes.data : [];
            setActiveDeliveries(myOrders.filter((o) => ['MATCHED', 'PICKED_UP', 'IN_TRANSIT'].includes(o.status)));
            setSavedRoutes(Array.isArray(routeRes.data) ? routeRes.data : []);
            setVehicles(Array.isArray(vehRes.data) ? vehRes.data : []);
            setIssues(Array.isArray(issRes.data) ? issRes.data : []);
        }
        finally {
            setLoading(false);
        }
    }, []);
    useEffect(() => {
        loadAll();
    }, [loadAll]);
    useEffect(() => {
        if (!tripOrigin || !tripDestination) {
            setRoutePreview(null);
            setRoutePreviewError(null);
            return;
        }
        let cancelled = false;
        setRoutePreviewLoading(true);
        setRoutePreviewError(null);
        previewCommuteRoute({
            originLatitude: tripOrigin.latitude,
            originLongitude: tripOrigin.longitude,
            destinationLatitude: tripDestination.latitude,
            destinationLongitude: tripDestination.longitude,
            maxDetourMinutes,
            availableCapacityTier: capacityTier,
        })
            .then((preview) => {
                if (!cancelled) {
                    setRoutePreview(preview);
                }
            })
            .catch((err) => {
                if (!cancelled) {
                    setRoutePreview(null);
                    setRoutePreviewError(err.response?.data?.message || 'Unable to generate commute route between these points.');
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setRoutePreviewLoading(false);
                }
            });
        return () => {
            cancelled = true;
        };
    }, [
        tripOrigin?.latitude,
        tripOrigin?.longitude,
        tripDestination?.latitude,
        tripDestination?.longitude,
        maxDetourMinutes,
        capacityTier,
    ]);
    useEffect(() => {
        if (!savedOrigin || !savedDestination) {
            setSavedPreview(null);
            setSavedPreviewError(null);
            return;
        }
        let cancelled = false;
        setSavedPreviewError(null);
        previewCommuteRoute({
            originLatitude: savedOrigin.latitude,
            originLongitude: savedOrigin.longitude,
            destinationLatitude: savedDestination.latitude,
            destinationLongitude: savedDestination.longitude,
        })
            .then((p) => {
                if (!cancelled)
                    setSavedPreview(p);
            })
            .catch((err) => {
                if (!cancelled) {
                    setSavedPreview(null);
                    setSavedPreviewError(err.response?.data?.message || 'Unable to preview saved route.');
                }
            });
        return () => {
            cancelled = true;
        };
    }, [savedOrigin?.latitude, savedOrigin?.longitude, savedDestination?.latitude, savedDestination?.longitude]);
    const handleSwapTripLocations = () => {
        setTripOrigin(tripDestination);
        setTripDestination(tripOrigin);
    };
    const handleClearTripLocations = () => {
        setTripOrigin(null);
        setTripDestination(null);
        setRoutePreview(null);
        setRoutePreviewError(null);
    };
    const canPublishTrip = Boolean(
        tripOrigin &&
        tripDestination &&
        !routePreviewLoading &&
        routePreview &&
        !routePreviewError &&
        (!requireVerifiedRoute || routePreview.verifiedRoute)
    );
    const handlePublishTrip = async (e) => {
        e.preventDefault();
        setFeedback(null);
        if (!tripOrigin || !tripDestination) {
            setFeedback({ type: 'error', text: 'Select both a starting location and destination on the map before publishing.' });
            return;
        }
        if (!routePreview || routePreviewError) {
            setFeedback({ type: 'error', text: routePreviewError || 'Valid route preview is required before publishing.' });
            return;
        }
        if (requireVerifiedRoute && !routePreview.verifiedRoute) {
            setFeedback({ type: 'error', text: 'Verified OSRM road route is unavailable right now. Uncheck strict route verification or try adjusting locations.' });
            return;
        }
        setPublishingTrip(true);
        try {
            await apiClient.post('/api/trips', {
                originLatitude: tripOrigin.latitude,
                originLongitude: tripOrigin.longitude,
                destinationLatitude: tripDestination.latitude,
                destinationLongitude: tripDestination.longitude,
                originAddress: tripOrigin.address || 'Selected Starting Location',
                destinationAddress: tripDestination.address || 'Selected Destination',
                requireVerifiedRoute,
                departureTime: new Date(departureTime).toISOString(),
                maxDetourMinutes,
                availableCapacityTier: capacityTier,
            });
            setShowTripForm(false);
            handleClearTripLocations();
            setFeedback({ type: 'success', text: 'Commute trip published and matched against corridor orders.' });
            await Promise.all([loadAll(), refreshUser()]);
        }
        catch (err) {
            setFeedback({ type: 'error', text: err.response?.data?.message || 'Unable to publish commute trip.' });
        }
        finally {
            setPublishingTrip(false);
        }
    };
    const handleAcceptOrder = async (orderId) => {
        if (!selectedTrip)
            return;
        setFeedback(null);
        try {
            await apiClient.post(`/api/trips/${selectedTrip.id}/accept-order/${orderId}`);
            setFeedback({ type: 'success', text: `Accepted Order #${orderId} onto Trip #${selectedTrip.id}.` });
            await Promise.all([loadAll(), refreshWallet()]);
            setActiveTab('deliveries');
        }
        catch (err) {
            setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to accept order.' });
        }
    };
    const handleTripStatus = async (tripId, status) => {
        await apiClient.patch(`/api/trips/${tripId}/status`, null, { params: { status } });
        await loadAll();
    };
    const handleAddSavedRoute = async (e) => {
        e.preventDefault();
        setFeedback(null);
        if (!savedOrigin || !savedDestination || savedPreviewError) {
            setFeedback({ type: 'error', text: savedPreviewError || 'Pick both starting and destination pins for the saved commute route.' });
            return;
        }
        try {
            await apiClient.post('/api/commuter/routes', {
                routeName,
                originLabel: savedOrigin.address || 'Starting Point',
                originLatitude: savedOrigin.latitude,
                originLongitude: savedOrigin.longitude,
                destinationLabel: savedDestination.address || 'Destination',
                destinationLatitude: savedDestination.latitude,
                destinationLongitude: savedDestination.longitude,
                preferredDepartureTime: routeTime,
                daysOfWeek: routeDays,
                maxDetourMinutes: 15,
                capacityTier: vehicles.find((v) => v.isPrimary)?.capacityTier || 'BACKPACK',
            });
            setRouteName('');
            setFeedback({ type: 'success', text: 'Saved daily commute route template.' });
            await loadAll();
        }
        catch (err) {
            setFeedback({ type: 'error', text: err.response?.data?.message || 'Unable to save commute route.' });
        }
    };
    const handleLaunchRoute = async (routeId) => {
        await apiClient.post(`/api/commuter/routes/${routeId}/publish-trip`);
        setFeedback({ type: 'success', text: 'Live commute trip published from saved corridor!' });
        await loadAll();
        setActiveTab('corridors');
    };
    const handleAddVehicle = async (e) => {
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
    const handleReportIssue = async (e) => {
        e.preventDefault();
        if (!issueOrderId)
            return;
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
        if (minBounty && Number(m.order.deliveryFee) < Number(minBounty))
            return false;
        if (maxDetourFilter && m.estimatedDetourMinutes > Number(maxDetourFilter))
            return false;
        return true;
    });
    const trust = analytics?.trustStatus;
    return (<div className="space-y-6">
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

        <button type="button" onClick={() => {
            setShowTripForm((v) => !v);
            setActiveTab('corridors');
        }} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer">
          <PlusCircle className="w-4 h-4"/>
          <span>{showTripForm ? 'Close Trip Builder' : 'Publish New Commute Trip'}</span>
        </button>
      </div>

      {/* Stationary Safety Banner */}
      <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-amber-950">
        <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5"/>
        <span>
          <strong>Stationary Handoff Protocol:</strong> Configure routes prior to departure and perform OTP/photo confirmations strictly while safely parked.
        </span>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2E8E4] rounded-2xl p-4 space-y-1">
          <div className="text-xs text-[#4A5D54] flex items-center gap-1">
            <Wallet className="w-3.5 h-3.5 text-emerald-700"/>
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
            {trust?.canAcceptOrders ? (<>
                <ShieldCheck className="w-4 h-4 text-emerald-600"/>
                <span className="text-emerald-800">
                  {trust.unrestricted ? 'Verified Unrestricted' : `Cap ₹${trust.maxAllowedOrderAmount ?? 500}`}
                </span>
              </>) : (<>
                <ShieldAlert className="w-4 h-4 text-rose-600"/>
                <span className="text-rose-700">{trust?.restrictionReason || 'Complete KYC to accept orders'}</span>
              </>)}
          </div>
        </div>
      </div>

      {feedback && (<div className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-800'}`}>
          <CheckCircle2 className="w-4 h-4 shrink-0"/>
          <span>{feedback.text}</span>
        </div>)}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E2E8E4] pb-3">
        {[
            { id: 'corridors', label: `Corridors & Matches (${matches.length})`, icon: Navigation },
            { id: 'deliveries', label: `Active Deliveries (${activeDeliveries.length})`, icon: KeyRound },
            { id: 'routes', label: `Saved Routes (${savedRoutes.length})`, icon: Route },
            { id: 'vehicles', label: `Vehicles & Earnings (${vehicles.length})`, icon: Bike },
        ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (<button key={tab.id} type="button" onClick={() => setActiveTab(tab.id)} className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${active
                    ? 'bg-[#0E1F17] border-[#0E1F17] text-white'
                    : 'bg-white border-[#E2E8E4] text-[#4A5D54] hover:text-[#0E1F17]'}`}>
              <Icon className="w-3.5 h-3.5"/>
              <span>{tab.label}</span>
            </button>);
        })}
      </div>

      {loading && !analytics && <div className="text-sm text-[#4A5D54]">Loading commuter data...</div>}

      {/* TAB 1: CORRIDORS & MATCHES */}
      {activeTab === 'corridors' && (<div className="space-y-6">
          {showTripForm && (<form onSubmit={handlePublishTrip} className="bg-white border border-emerald-300 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8E4] pb-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#0E1F17]">
                    Publish Commute Corridor
                  </h2>
                  <p className="text-xs text-[#4A5D54]">
                    Pick your starting location and destination on the map or search by landmark, station, or street.
                  </p>
                </div>
                <button type="button" onClick={() => setShowTripForm(false)} className="text-xs font-semibold text-[#4A5D54] hover:text-[#0E1F17] cursor-pointer">
                  Cancel
                </button>
              </div>

              <MapLocationPicker
                mode="route"
                origin={tripOrigin}
                destination={tripDestination}
                onOriginChange={setTripOrigin}
                onDestinationChange={setTripDestination}
                onSwap={handleSwapTripLocations}
                onClear={handleClearTripLocations}
                routePreview={routePreview}
                routePreviewLoading={routePreviewLoading}
                routePreviewError={routePreviewError}
                height="460px"
              >
                {/* Live Route Summary Card below Location Inputs */}
                <div className="p-4 rounded-xl border border-[#E2E8E4] bg-[#FAFBF9] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-xs uppercase tracking-wider text-[#0E1F17]">
                      Route Summary
                    </span>
                    {routePreviewLoading ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#4A5D54]">
                        <Loader2 className="w-3 h-3 animate-spin"/> Computing...
                      </span>
                    ) : routePreview ? (
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                        routePreview.verifiedRoute
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-amber-50 border-amber-200 text-amber-900'
                      }`}>
                        {routePreview.verifiedRoute ? 'Verified OSRM Route' : 'Estimated Route'}
                      </span>
                    ) : (
                      <span className="text-[11px] text-[#4A5D54]">Awaiting both pins</span>
                    )}
                  </div>

                  {routePreview ? (
                    <>
                      <div className="grid grid-cols-3 gap-2 text-center bg-white border border-[#E2E8E4] rounded-lg p-2.5">
                        <div>
                          <div className="text-[10px] text-[#4A5D54]">Distance</div>
                          <div className="font-mono font-bold text-sm text-[#0E1F17] tabular-nums">
                            {routePreview.distanceKm} km
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-[#4A5D54]">Est. Travel</div>
                          <div className="font-mono font-bold text-sm text-[#0E1F17] tabular-nums">
                            ~{Math.round(routePreview.estimatedDurationMinutes)} min
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-[#4A5D54]">Match Band</div>
                          <div className="font-mono font-bold text-sm text-emerald-700 tabular-nums">
                            {((routePreview.corridorRadiusMeters || 3000) / 1000).toFixed(0)} km
                          </div>
                        </div>
                      </div>
                      <p className="text-[11px] text-[#4A5D54] leading-snug">
                        {routePreview.routingNote}
                      </p>
                    </>
                  ) : (
                    <p className="text-xs text-[#4A5D54]">
                      Select both a starting point and destination to preview travel distance, duration, and your 3 km parcel matching corridor.
                    </p>
                  )}
                </div>

                {/* Departure Time, Max Detour & Carry Capacity */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="commute-departure" className="block text-xs font-semibold mb-1">
                      Departure
                    </label>
                    <input
                      id="commute-departure"
                      type="datetime-local"
                      required
                      value={departureTime}
                      onChange={(e) => setDepartureTime(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#E2E8E4] text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="commute-detour" className="block text-xs font-semibold mb-1">
                      Max Detour (min)
                    </label>
                    <input
                      id="commute-detour"
                      type="number"
                      min="5"
                      max="60"
                      value={maxDetourMinutes}
                      onChange={(e) => setMaxDetourMinutes(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl border border-[#E2E8E4] text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="commute-capacity" className="block text-xs font-semibold mb-1">
                      Package Capacity
                    </label>
                    <select
                      id="commute-capacity"
                      value={capacityTier}
                      onChange={(e) => setCapacityTier(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#E2E8E4] text-xs bg-white"
                    >
                      <option value="BACKPACK">Backpack</option>
                      <option value="TWO_WHEELER_FOOTBOARD">Two-Wheeler Footboard</option>
                      <option value="CAR_TRUNK">Car Trunk</option>
                    </select>
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs text-[#4A5D54] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={requireVerifiedRoute}
                    onChange={(e) => setRequireVerifiedRoute(e.target.checked)}
                  />
                  <span>Require verified OSRM road route (prevent heuristic-only fallback)</span>
                </label>

                <button
                  type="submit"
                  disabled={!canPublishTrip || publishingTrip}
                  className="w-full py-3 px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-emerald-800/50 disabled:text-white/80 disabled:cursor-not-allowed text-white text-sm font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  {publishingTrip ? 'Publishing Commute...' : 'Publish Commute'}
                </button>
              </MapLocationPicker>
            </form>)}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 space-y-3">
              <h2 className="font-display text-base font-bold text-[#0E1F17]">My Commute Trips</h2>
              {trips.length === 0 ? (<div className="bg-white border border-[#E2E8E4] rounded-2xl p-6 text-xs text-[#4A5D54]">
                  No trips published yet. Use “Publish New Commute Trip” or launch from Saved Routes.
                </div>) : (trips.map((trip) => (<div key={trip.id} onClick={() => {
                    setSelectedTrip(trip);
                    loadMatches(trip.id);
                }} className={`p-4 rounded-2xl border cursor-pointer space-y-2 ${selectedTrip?.id === trip.id
                    ? 'bg-white border-emerald-600 ring-2 ring-emerald-600/15'
                    : 'bg-white border-[#E2E8E4]'}`}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-[#0E1F17]">Trip #{trip.id}</span>
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">
                        {trip.status}
                      </span>
                    </div>
                    {trip.originAddress && trip.destinationAddress && (
                      <div className="text-xs font-semibold text-[#0E1F17] leading-snug">
                        {trip.originAddress} → {trip.destinationAddress}
                      </div>
                    )}
                    <div className="text-xs text-[#4A5D54] flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5"/>
                      <span>{new Date(trip.departureTime).toLocaleString()}</span>
                    </div>
                    <div className="text-[11px] font-mono text-[#4A5D54]">
                      {trip.routeDistanceKm ? `${trip.routeDistanceKm} km • ` : ''}
                      {trip.availableCapacityTier} • Max {trip.maxDetourMinutes}m detour
                    </div>
                    {['OPEN', 'ACTIVE'].includes(trip.status) && (<div className="flex gap-2 pt-2 border-t border-[#E2E8E4]/70">
                        <button type="button" onClick={(e) => {
                        e.stopPropagation();
                        handleTripStatus(trip.id, 'COMPLETED');
                    }} className="text-[11px] font-semibold text-emerald-700 hover:underline cursor-pointer">
                          Mark Complete
                        </button>
                        <button type="button" onClick={(e) => {
                        e.stopPropagation();
                        handleTripStatus(trip.id, 'CANCELLED');
                    }} className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer">
                          Cancel Trip
                        </button>
                      </div>)}
                  </div>)))}
            </div>

            <div className="lg:col-span-8 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-base font-bold text-[#0E1F17]">
                  Corridor-Matched Orders {selectedTrip ? `(Trip #${selectedTrip.id})` : ''}
                </h2>
                <div className="flex gap-2">
                  <input type="number" placeholder="Min Bounty ₹" value={minBounty} onChange={(e) => setMinBounty(e.target.value)} className="w-32 px-2.5 py-1.5 rounded-lg border border-[#E2E8E4] bg-white text-xs"/>
                  <input type="number" placeholder="Max Detour min" value={maxDetourFilter} onChange={(e) => setMaxDetourFilter(e.target.value)} className="w-36 px-2.5 py-1.5 rounded-lg border border-[#E2E8E4] bg-white text-xs"/>
                </div>
              </div>

              {filteredMatches.length === 0 ? (<div className="bg-white border border-[#E2E8E4] rounded-2xl p-8 text-center text-xs text-[#4A5D54]">
                  No open orders match your corridor tolerances right now.
                </div>) : (<div className="space-y-3">
                  {filteredMatches.map((m) => (<div key={m.order.id} className="bg-white border border-[#E2E8E4] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
                        <button type="button" onClick={() => handleAcceptOrder(m.order.id)} className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer">
                          Accept &amp; Claim
                        </button>
                      </div>
                    </div>))}
                </div>)}
            </div>
          </div>
        </div>)}

      {/* TAB 2: ACTIVE DELIVERIES */}
      {activeTab === 'deliveries' && (<div className="space-y-4">
          {activeDeliveries.length === 0 ? (<div className="bg-white border border-[#E2E8E4] rounded-2xl p-10 text-center text-sm text-[#4A5D54]">
              No active deliveries claimed yet. Accept matched orders from your Commute Corridors tab.
            </div>) : (activeDeliveries.map((ord) => (<div key={ord.id} className="bg-white border border-[#E2E8E4] rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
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
                  {ord.status === 'MATCHED' && (<button type="button" onClick={() => setOtpModalOrder({ id: ord.id, type: 'PICKUP' })} className="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold cursor-pointer">
                      Verify Pickup OTP
                    </button>)}
                  {['PICKED_UP', 'IN_TRANSIT'].includes(ord.status) && (<button type="button" onClick={() => setOtpModalOrder({ id: ord.id, type: 'DELIVERY' })} className="px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold cursor-pointer">
                      Verify Doorstep OTP
                    </button>)}
                  <Link to={`/tracking/${ord.id}`} className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-[#E2E8E4] text-xs font-semibold text-[#0E1F17]">
                    <MapPin className="w-3.5 h-3.5 text-emerald-700"/> Live Map &amp; Chat
                  </Link>
                  <button type="button" onClick={() => setIssueOrderId(ord.id)} className="px-3 py-2 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 text-xs font-semibold cursor-pointer">
                    Log Delay / Issue
                  </button>
                </div>
              </div>)))}

          {issueOrderId != null && (<form onSubmit={handleReportIssue} className="bg-white border border-amber-300 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-base text-[#0E1F17]">
                  Log Issue for Order #{issueOrderId}
                </h3>
                <button type="button" onClick={() => setIssueOrderId(null)} className="text-xs font-semibold text-[#4A5D54] cursor-pointer">
                  <XCircle className="w-4 h-4"/>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select value={issueType} onChange={(e) => setIssueType(e.target.value)} className="px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm bg-white">
                  <option value="TRAFFIC_DELAY">Severe Traffic / Corridor Delay</option>
                  <option value="STORE_CLOSED">Storefront Counter Closed</option>
                  <option value="RECIPIENT_UNREACHABLE">Recipient Unreachable at Drop</option>
                  <option value="PACKAGE_CONCERN">Package Seal / Size Mismatch</option>
                </select>
                <select value={issueSeverity} onChange={(e) => setIssueSeverity(e.target.value)} className="px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm bg-white">
                  <option value="LOW">LOW Severity</option>
                  <option value="MEDIUM">MEDIUM Severity</option>
                  <option value="HIGH">HIGH Severity</option>
                </select>
              </div>
              <textarea rows={2} required placeholder="Describe current situation cleanly for buyer & support visibility..." value={issueNotes} onChange={(e) => setIssueNotes(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm"/>
              <button type="submit" className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold cursor-pointer">
                Submit Issue Log
              </button>
            </form>)}
        </div>)}

      {/* TAB 3: SAVED COMMUTE ROUTES */}
      {activeTab === 'routes' && (<div className="space-y-6">
          <form onSubmit={handleAddSavedRoute} className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-5">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0E1F17]">Save Regular Commute Corridor</h2>
              <p className="text-xs text-[#4A5D54]">
                Save recurring neighborhood corridors visually using the interactive map so you can launch them in one click.
              </p>
            </div>
            <MapLocationPicker
              mode="route"
              origin={savedOrigin}
              destination={savedDestination}
              onOriginChange={setSavedOrigin}
              onDestinationChange={setSavedDestination}
              onSwap={() => {
                setSavedOrigin(savedDestination);
                setSavedDestination(savedOrigin);
              }}
              onClear={() => {
                setSavedOrigin(null);
                setSavedDestination(null);
                setSavedPreview(null);
              }}
              routePreview={savedPreview}
              routePreviewError={savedPreviewError}
              height="340px"
            >
              <div className="space-y-3 pt-1">
                <div>
                  <label className="block text-xs font-semibold mb-1">Template Name</label>
                  <input required placeholder="e.g., Morning Office Commute" value={routeName} onChange={(e) => setRouteName(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#E2E8E4] text-sm"/>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Preferred Departure</label>
                    <input value={routeTime} onChange={(e) => setRouteTime(e.target.value)} placeholder="09:00" className="w-full px-3 py-2 rounded-xl border border-[#E2E8E4] text-sm"/>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Schedule Days</label>
                    <input value={routeDays} onChange={(e) => setRouteDays(e.target.value)} placeholder="MON-FRI" className="w-full px-3 py-2 rounded-xl border border-[#E2E8E4] text-sm"/>
                  </div>
                </div>
                <button type="submit" disabled={!savedOrigin || !savedDestination || Boolean(savedPreviewError)} className="w-full px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-emerald-800/50 disabled:text-white/80 disabled:cursor-not-allowed text-white text-sm font-semibold cursor-pointer">
                  Save Corridor Template
                </button>
              </div>
            </MapLocationPicker>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {savedRoutes.length === 0 ? (<div className="bg-white border border-[#E2E8E4] rounded-2xl p-8 text-center text-sm text-[#4A5D54]">
                No saved commute routes yet.
              </div>) : (savedRoutes.map((rt) => (<div key={rt.id} className="bg-white border border-[#E2E8E4] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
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
                    <button type="button" onClick={() => handleLaunchRoute(rt.id)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold cursor-pointer">
                      <Play className="w-3.5 h-3.5"/>
                      <span>Go Live Now</span>
                    </button>
                    <button type="button" onClick={async () => {
                    await apiClient.delete(`/api/commuter/routes/${rt.id}`);
                    await loadAll();
                }} className="p-2 text-slate-400 hover:text-rose-600 cursor-pointer">
                      <Trash2 className="w-4 h-4"/>
                    </button>
                  </div>
                </div>)))}
          </div>
        </div>)}

      {/* TAB 4: VEHICLES & EARNINGS HISTORY */}
      {activeTab === 'vehicles' && (<div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-5">
            <form onSubmit={handleAddVehicle} className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-3">
              <h2 className="font-display text-lg font-bold text-[#0E1F17]">Register Carry Vehicle</h2>
              <select value={vehicleType} onChange={(e) => setVehicleType(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm bg-white">
                <option value="WALK_TRANSIT">Metro / Walk Transit</option>
                <option value="BICYCLE">Bicycle</option>
                <option value="TWO_WHEELER">Two-Wheeler / Scooter</option>
                <option value="CAR">Car / Hatchback</option>
              </select>
              <input required placeholder="Model (e.g., Honda Activa 6G / Metro)" value={modelName} onChange={(e) => setModelName(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm"/>
              <div className="grid grid-cols-2 gap-3">
                <input placeholder="Reg Plate (optional)" value={regNo} onChange={(e) => setRegNo(e.target.value)} className="px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm"/>
                <input placeholder="Color" value={vehicleColor} onChange={(e) => setVehicleColor(e.target.value)} className="px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm"/>
              </div>
              <select value={vehicleTier} onChange={(e) => setVehicleTier(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm bg-white">
                <option value="BACKPACK">BACKPACK</option>
                <option value="TWO_WHEELER_FOOTBOARD">TWO_WHEELER_FOOTBOARD</option>
                <option value="CAR_TRUNK">CAR_TRUNK</option>
              </select>
              <button type="submit" className="w-full px-4 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-semibold cursor-pointer">
                Save Vehicle
              </button>
            </form>

            <div className="space-y-2.5">
              {vehicles.map((v) => (<div key={v.id} className="bg-white border border-[#E2E8E4] rounded-xl p-4 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-sm text-[#0E1F17]">
                      {v.modelName} {v.isPrimary ? '(Primary)' : ''}
                    </div>
                    <div className="font-mono text-[11px] text-[#4A5D54]">
                      {v.vehicleType} • {v.capacityTier} {v.registrationNumber ? `• ${v.registrationNumber}` : ''}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {!v.isPrimary && (<button type="button" onClick={async () => {
                        await apiClient.patch(`/api/commuter/vehicles/${v.id}/primary`);
                        await loadAll();
                    }} className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer">
                        Primary
                      </button>)}
                    <button type="button" onClick={async () => {
                    await apiClient.delete(`/api/commuter/vehicles/${v.id}`);
                    await loadAll();
                }} className="text-slate-400 hover:text-rose-600 cursor-pointer">
                      <Trash2 className="w-4 h-4"/>
                    </button>
                  </div>
                </div>))}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-3">
              <h2 className="font-display text-lg font-bold text-[#0E1F17]">Completed Delivery Payout History</h2>
              {!analytics?.recentCompletedDeliveries?.length ? (<p className="text-sm text-[#4A5D54]">No completed commuter payouts recorded yet.</p>) : (<div className="divide-y divide-[#E2E8E4]/70">
                  {analytics.recentCompletedDeliveries.map((o) => (<div key={o.id} className="py-3 first:pt-0 flex items-center justify-between text-sm">
                      <div>
                        <div className="font-bold text-[#0E1F17]">Order #{o.id} — {o.productTitle}</div>
                        <div className="text-xs text-[#4A5D54]">{o.pickupAddress} → {o.dropAddress}</div>
                      </div>
                      <div className="font-mono font-bold text-emerald-700 tabular-nums">
                        +₹{Number(o.deliveryFee).toFixed(2)}
                      </div>
                    </div>))}
                </div>)}
            </div>

            {issues.length > 0 && (<div className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-3">
                <h2 className="font-display text-base font-bold text-[#0E1F17]">Logged Delivery Issues</h2>
                {issues.map((i) => (<div key={i.id} className="text-xs text-[#4A5D54] flex justify-between border-b border-[#E2E8E4]/60 pb-2">
                    <span>
                      <strong>Order #{i.orderId} [{i.issueType}]</strong>: {i.notes}
                    </span>
                    <span className="font-mono font-semibold">{i.status}</span>
                  </div>))}
              </div>)}
          </div>
        </div>)}

      {otpModalOrder && (<OtpVerificationModal isOpen={true} orderId={otpModalOrder.id} otpType={otpModalOrder.type} onClose={() => setOtpModalOrder(null)} onSuccess={() => {
                setOtpModalOrder(null);
                loadAll();
                refreshWallet();
            }}/>)}
    </div>);
};
