import React, { useEffect, useMemo, useState } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  Circle,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import L from 'leaflet';
import {
  Search,
  LocateFixed,
  ArrowUpDown,
  RotateCcw,
  MapPin,
  Navigation,
  AlertCircle,
  Loader2,
  X,
} from 'lucide-react';
import {
  searchAddresses,
  reverseGeocodePoint,
  requestBrowserLocation,
} from '../services/geocodingService';

const DEFAULT_CENTER = [12.9716, 77.5946]; // Bengaluru fallback viewport only until user pins location

const createMarkerIcon = (bgColor, label, ringColor) =>
  L.divIcon({
    className: 'gullydrop-picker-pin',
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-92%);">
        <div style="background:${bgColor};color:#ffffff;font-family:'Work Sans',sans-serif;font-weight:700;font-size:11px;padding:4px 9px;border-radius:9999px;border:2px solid #ffffff;box-shadow:0 4px 12px rgba(14,31,23,0.28);white-space:nowrap;">
          ${label}
        </div>
        <div style="width:12px;height:12px;margin-top:3px;border-radius:9999px;background:${bgColor};border:2.5px solid #ffffff;box-shadow:0 0 0 4px ${ringColor};"></div>
      </div>
    `,
    iconSize: [24, 38],
    iconAnchor: [12, 34],
  });

const startIcon = createMarkerIcon('#059669', 'Start', 'rgba(5,150,105,0.28)');
const destIcon = createMarkerIcon('#DC2626', 'Destination', 'rgba(220,38,38,0.25)');
const singleIcon = createMarkerIcon('#047857', 'Pinned Spot', 'rgba(4,120,87,0.25)');

const currentGpsIcon = L.divIcon({
  className: 'gullydrop-gps-pin',
  html: `
    <div style="width:16px;height:16px;border-radius:9999px;background:#0284C7;border:3px solid #ffffff;box-shadow:0 0 0 6px rgba(2,132,199,0.25);transform:translate(-50%,-50%);"></div>
  `,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

const MapClickObserver = ({ onPick }) => {
  useMapEvents({
    click(e) {
      onPick(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    },
  });
  return null;
};

const MapViewportController = ({ points, focusLat, focusLng, focusAccuracy, focusSeq }) => {
  const map = useMap();

  const uniquePoints = useMemo(() => {
    const seen = new Set();
    const deduped = [];
    for (const p of points) {
      if (!Array.isArray(p) || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue;
      const key = `${p[0].toFixed(4)},${p[1].toFixed(4)}`;
      if (!seen.has(key)) {
        seen.add(key);
        deduped.push([p[0], p[1]]);
      }
    }
    return deduped;
  }, [points]);

  const signature = useMemo(
    () => uniquePoints.map((p) => `${p[0].toFixed(4)},${p[1].toFixed(4)}`).join('|'),
    [uniquePoints]
  );

  useEffect(() => {
    if (uniquePoints.length >= 2) {
      const bounds = L.latLngBounds(uniquePoints);
      map.fitBounds(bounds, { padding: [46, 46], maxZoom: 15 });
    } else if (uniquePoints.length === 1) {
      const zoom = focusAccuracy != null && focusAccuracy <= 100 ? 16 : 14;
      map.setView(uniquePoints[0], Math.max(map.getZoom(), zoom));
    }
  }, [signature, map]);

  useEffect(() => {
    if (focusSeq > 0 && Number.isFinite(focusLat) && Number.isFinite(focusLng)) {
      const targetZoom = focusAccuracy != null && focusAccuracy <= 100 ? 16 : focusAccuracy > 1500 ? 12 : 15;
      map.setView([focusLat, focusLng], targetZoom);
    }
  }, [focusSeq, focusLat, focusLng, focusAccuracy, map]);

  return null;
};

function sampleCorridorPoints(routeCoordinates, origin, destination) {
  if (Array.isArray(routeCoordinates) && routeCoordinates.length >= 2) {
    const maxSamples = 8;
    if (routeCoordinates.length <= maxSamples) {
      return routeCoordinates;
    }
    const sampled = [];
    const step = (routeCoordinates.length - 1) / (maxSamples - 1);
    for (let i = 0; i < maxSamples; i += 1) {
      const idx = Math.round(i * step);
      sampled.push(routeCoordinates[idx]);
    }
    return sampled;
  }
  const fallback = [];
  if (origin) fallback.push([origin.latitude, origin.longitude]);
  if (destination) fallback.push([destination.latitude, destination.longitude]);
  return fallback;
}

export const MapLocationPicker = ({
  mode = 'single',
  // Single-point props
  value = null,
  onChange,
  addressLabel = 'Selected Address',
  addressPlaceholder = 'Click on the map, drag pin, or search an address',
  addressRequired = false,
  // Route props
  origin = null,
  destination = null,
  onOriginChange,
  onDestinationChange,
  onSwap,
  onClear,
  routePreview = null,
  routePreviewLoading = false,
  routePreviewError = null,
  showCorridor = true,
  searchPlaceholder = 'Search street, locality, landmark, station, college, or office...',
  height = mode === 'route' ? '460px' : '250px',
  children,
}) => {
  const [activeTarget, setActiveTarget] = useState('origin');
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [searchAttribution, setSearchAttribution] = useState(null);
  const [searchFeedback, setSearchFeedback] = useState(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState(null);
  const [geoNotice, setGeoNotice] = useState(null);
  const [coarseCandidate, setCoarseCandidate] = useState(null);
  const [reverseNote, setReverseNote] = useState(null);
  const [reverseBusy, setReverseBusy] = useState(false);
  const [currentUserPin, setCurrentUserPin] = useState(null);
  const [gpsFocusSeq, setGpsFocusSeq] = useState(0);

  const isRoute = mode === 'route';

  const applyCoordinates = async (target, latitude, longitude, knownAddress = null) => {
    setReverseNote(null);
    setCoarseCandidate(null);
    let resolvedAddress = knownAddress;

    if (!resolvedAddress) {
      setReverseBusy(true);
      const rev = await reverseGeocodePoint(latitude, longitude);
      setReverseBusy(false);
      if (rev.address) {
        resolvedAddress = rev.address;
      } else {
        resolvedAddress = 'Pinned map location';
        if (rev.errorMessage) {
          setReverseNote(rev.errorMessage);
        }
      }
    }

    const nextLoc = {
      address: resolvedAddress,
      latitude,
      longitude,
    };

    if (!isRoute) {
      onChange?.(nextLoc);
      return;
    }

    if (target === 'origin') {
      onOriginChange?.(nextLoc);
      if (!destination) {
        setActiveTarget('destination');
      }
    } else {
      onDestinationChange?.(nextLoc);
    }
  };

  const handleSearch = async () => {
    setGeoError(null);
    setSearchFeedback(null);
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchFeedback('Type at least 2 characters (street, locality, landmark, station, etc.) and press Search.');
      setSearchResults([]);
      setShowDropdown(false);
      return;
    }

    setSearching(true);
    const res = await searchAddresses(q, 6);
    setSearching(false);
    setSearchAttribution(res.attribution || '© OpenStreetMap contributors');

    if (!res.available) {
      setSearchResults([]);
      setShowDropdown(false);
      setSearchFeedback(
        res.errorMessage ||
          'Address search is unavailable right now. You can click directly on the map or drag markers.'
      );
      return;
    }

    const list = Array.isArray(res.results) ? res.results : [];
    setSearchResults(list);
    setShowDropdown(true);
    if (list.length === 0) {
      setSearchFeedback(
        res.errorMessage ||
          'No matching locations found. Try adding city/landmark name or select on the map.'
      );
    }
  };

  const handleSelectSearchResult = (item) => {
    setShowDropdown(false);
    setSearchFeedback(null);
    setSearchQuery('');
    const target = isRoute ? activeTarget : 'single';
    applyCoordinates(target, item.latitude, item.longitude, item.shortLabel || item.displayName);
  };

  const handleUseCurrentLocation = async () => {
    setGeoError(null);
    setGeoNotice(null);
    setCoarseCandidate(null);
    setSearchFeedback(null);
    setLocating(true);
    try {
      const gps = await requestBrowserLocation();
      setCurrentUserPin({
        latitude: gps.latitude,
        longitude: gps.longitude,
        accuracyMeters: gps.accuracyMeters,
      });
      setGpsFocusSeq((n) => n + 1);

      if (gps.isCoarse && gps.accuracyMeters != null) {
        const km = (gps.accuracyMeters / 1000).toFixed(1);
        setCoarseCandidate(gps);
        setGeoError(
          `Device only returned a coarse network/IP estimate (±${km} km), which may be far from your real location. Click your exact spot on the map or search your street instead.`
        );
        return;
      }

      const target = isRoute ? 'origin' : 'single';
      if (isRoute) setActiveTarget('origin');
      await applyCoordinates(target, gps.latitude, gps.longitude);
      if (gps.accuracyMeters != null) {
        setGeoNotice(
          gps.accuracyMeters <= 100
            ? `Current location pinned cleanly (±${gps.accuracyMeters}m accuracy). Drag pin anytime to fine-tune.`
            : `Approximate location pinned (±${gps.accuracyMeters}m). Drag pin on the map if needed.`
        );
      }
    } catch (err) {
      setGeoError(err.message || 'Unable to detect your current location.');
    } finally {
      setLocating(false);
    }
  };

  const handleConfirmCoarseLocation = async () => {
    if (!coarseCandidate) return;
    const gps = coarseCandidate;
    setCoarseCandidate(null);
    setGeoError(null);
    const target = isRoute ? 'origin' : 'single';
    if (isRoute) setActiveTarget('origin');
    await applyCoordinates(target, gps.latitude, gps.longitude);
    setGeoNotice(
      `Applied approximate device location (±${(gps.accuracyMeters / 1000).toFixed(1)} km). Drag pin on the map to adjust.`
    );
  };

  const handleClearLocations = () => {
    setSearchResults([]);
    setShowDropdown(false);
    setSearchFeedback(null);
    setGeoError(null);
    setGeoNotice(null);
    setCoarseCandidate(null);
    setReverseNote(null);
    if (isRoute) {
      setActiveTarget('origin');
      onClear?.();
    } else {
      onChange?.(null);
    }
  };

  const handleSwapLocations = () => {
    if (!isRoute) return;
    setGeoError(null);
    setReverseNote(null);
    onSwap?.();
  };

  const boundsPoints = useMemo(() => {
    const pts = [];
    if (isRoute) {
      if (origin) pts.push([origin.latitude, origin.longitude]);
      if (destination) pts.push([destination.latitude, destination.longitude]);
      if (Array.isArray(routePreview?.routeCoordinates) && routePreview.routeCoordinates.length > 0) {
        pts.push(...routePreview.routeCoordinates);
      }
    } else if (value && Number.isFinite(value.latitude) && Number.isFinite(value.longitude)) {
      pts.push([value.latitude, value.longitude]);
    }
    if (currentUserPin) {
      pts.push([currentUserPin.latitude, currentUserPin.longitude]);
    }
    return pts;
  }, [isRoute, origin, destination, routePreview, value, currentUserPin]);

  const initialCenter = useMemo(() => {
    if (!isRoute && value && Number.isFinite(value.latitude) && Number.isFinite(value.longitude)) {
      return [value.latitude, value.longitude];
    }
    if (isRoute && origin) {
      return [origin.latitude, origin.longitude];
    }
    if (isRoute && destination) {
      return [destination.latitude, destination.longitude];
    }
    return DEFAULT_CENTER;
  }, [isRoute, origin, destination, value]);

  const corridorSamples = useMemo(() => {
    if (!isRoute || !showCorridor) return [];
    return sampleCorridorPoints(routePreview?.routeCoordinates, origin, destination);
  }, [isRoute, showCorridor, routePreview, origin, destination]);

  const corridorRadius = routePreview?.corridorRadiusMeters || 3000;

  const mapCanvas = (
    <div className="space-y-2">
      <div
        style={{ height }}
        className="w-full rounded-2xl overflow-hidden border border-[#E2E8E4] bg-slate-100 relative z-0 shadow-xs"
      >
        <MapContainer center={initialCenter} zoom={13} className="w-full h-full">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapViewportController
            points={boundsPoints}
            focusLat={currentUserPin?.latitude}
            focusLng={currentUserPin?.longitude}
            focusAccuracy={currentUserPin?.accuracyMeters}
            focusSeq={gpsFocusSeq}
          />
          <MapClickObserver
            onPick={(lat, lng) => applyCoordinates(isRoute ? activeTarget : 'single', lat, lng)}
          />

          {/* 3 km PostGIS Corridor Visualization */}
          {isRoute &&
            corridorSamples.map((pt, idx) => (
              <Circle
                key={`corridor-${idx}`}
                center={pt}
                radius={corridorRadius}
                pathOptions={{
                  stroke: idx === 0 || idx === corridorSamples.length - 1,
                  color: '#059669',
                  weight: 1,
                  dashArray: '4, 4',
                  opacity: 0.35,
                  fillColor: '#10b981',
                  fillOpacity: 0.08,
                }}
              />
            ))}

          {/* Route Polyline (OSRM Verified vs Estimated Heuristic) */}
          {isRoute &&
            Array.isArray(routePreview?.routeCoordinates) &&
            routePreview.routeCoordinates.length > 1 && (
              <Polyline
                positions={routePreview.routeCoordinates}
                pathOptions={
                  routePreview.verifiedRoute
                    ? { color: '#047857', weight: 5, opacity: 0.9 }
                    : { color: '#D97706', weight: 4, dashArray: '8, 8', opacity: 0.85 }
                }
              />
            )}

          {isRoute &&
            (!routePreview?.routeCoordinates || routePreview.routeCoordinates.length < 2) &&
            origin &&
            destination && (
              <Polyline
                positions={[
                  [origin.latitude, origin.longitude],
                  [destination.latitude, destination.longitude],
                ]}
                pathOptions={{ color: '#64748b', weight: 3, dashArray: '6, 6', opacity: 0.7 }}
              />
            )}

          {/* Browser GPS Indicator + Accuracy Halo */}
          {currentUserPin && currentUserPin.accuracyMeters != null && (
            <Circle
              center={[currentUserPin.latitude, currentUserPin.longitude]}
              radius={Math.min(currentUserPin.accuracyMeters, 25000)}
              pathOptions={{
                color: '#0284C7',
                weight: 1.5,
                dashArray: '4, 4',
                opacity: 0.55,
                fillColor: '#38BDF8',
                fillOpacity: 0.12,
              }}
            />
          )}
          {currentUserPin && (
            <Marker
              position={[currentUserPin.latitude, currentUserPin.longitude]}
              icon={currentGpsIcon}
            >
              <Popup>
                Current Device Location
                {currentUserPin.accuracyMeters ? ` (±${currentUserPin.accuracyMeters}m)` : ''}
              </Popup>
            </Marker>
          )}

          {/* Single Mode Draggable Pin */}
          {!isRoute && value && Number.isFinite(value.latitude) && Number.isFinite(value.longitude) && (
            <Marker
              position={[value.latitude, value.longitude]}
              icon={singleIcon}
              draggable={true}
              eventHandlers={{
                dragend: (e) => {
                  const pos = e.target.getLatLng();
                  applyCoordinates(
                    'single',
                    Number(pos.lat.toFixed(6)),
                    Number(pos.lng.toFixed(6))
                  );
                },
              }}
            >
              <Popup>{value.address || 'Pinned location (drag to fine-tune)'}</Popup>
            </Marker>
          )}

          {/* Route Mode Draggable Origin & Destination Markers */}
          {isRoute && origin && (
            <Marker
              position={[origin.latitude, origin.longitude]}
              icon={startIcon}
              draggable={true}
              eventHandlers={{
                dragend: (e) => {
                  const pos = e.target.getLatLng();
                  applyCoordinates(
                    'origin',
                    Number(pos.lat.toFixed(6)),
                    Number(pos.lng.toFixed(6))
                  );
                },
              }}
            >
              <Popup>Starting Location: {origin.address || 'Drag to adjust starting point'}</Popup>
            </Marker>
          )}

          {isRoute && destination && (
            <Marker
              position={[destination.latitude, destination.longitude]}
              icon={destIcon}
              draggable={true}
              eventHandlers={{
                dragend: (e) => {
                  const pos = e.target.getLatLng();
                  applyCoordinates(
                    'destination',
                    Number(pos.lat.toFixed(6)),
                    Number(pos.lng.toFixed(6))
                  );
                },
              }}
            >
              <Popup>
                Destination Location: {destination.address || 'Drag to adjust destination'}
              </Popup>
            </Marker>
          )}
        </MapContainer>

        {/* Floating Map Guidance Strip */}
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-[400] flex flex-wrap items-center justify-between gap-2">
          <div className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 border border-[#E2E8E4] shadow-sm text-[11px] font-semibold text-[#0E1F17]">
            <MapPin
              className={`w-3.5 h-3.5 ${
                !isRoute || activeTarget === 'origin' ? 'text-emerald-700' : 'text-rose-600'
              }`}
            />
            <span>
              {isRoute
                ? activeTarget === 'origin'
                  ? 'Click map to set Starting Location or drag pins'
                  : 'Click map to set Destination or drag pins'
                : 'Click map or drag pin to refine exact spot'}
            </span>
          </div>
          {routePreviewLoading && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0E1F17] text-white text-[11px] font-semibold shadow-sm">
              <Loader2 className="w-3 h-3 animate-spin" />
              <span>Calculating route...</span>
            </div>
          )}
        </div>
      </div>

      {isRoute && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#4A5D54] px-1">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" /> Starting Pin
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-600 inline-block" /> Destination Pin
            </span>
            {showCorridor && (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/40 border border-emerald-700 inline-block" />{' '}
                3 km Match Corridor
              </span>
            )}
          </div>
          <span>Drag either pin anytime to adjust route</span>
        </div>
      )}
    </div>
  );

  const searchAndGpsBar = (
    <div className="space-y-2.5">
      {/* Mode selector buttons in route mode */}
      {isRoute && (
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Choose map click target">
          <button
            type="button"
            onClick={() => setActiveTarget('origin')}
            className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTarget === 'origin'
                ? 'bg-emerald-50 border-emerald-600 text-emerald-950 ring-2 ring-emerald-600/15'
                : 'bg-[#FAFBF9] border-[#E2E8E4] text-[#4A5D54] hover:text-[#0E1F17]'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-600" />
            <span>Select Starting Location</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTarget('destination')}
            className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTarget === 'destination'
                ? 'bg-rose-50 border-rose-500 text-rose-950 ring-2 ring-rose-500/15'
                : 'bg-[#FAFBF9] border-[#E2E8E4] text-[#4A5D54] hover:text-[#0E1F17]'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-rose-600" />
            <span>Select Destination</span>
          </button>
        </div>
      )}

      {/* Explicit Address Search (never keystroke autocomplete) */}
      <div className="relative" role="search">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#4A5D54] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSearch();
                }
              }}
              placeholder={
                isRoute
                  ? activeTarget === 'origin'
                    ? 'Search starting street, station, college, landmark...'
                    : 'Search destination street, office, landmark...'
                  : searchPlaceholder
              }
              aria-label={isRoute ? `Search ${activeTarget} address` : 'Search address'}
              className="w-full pl-9 pr-8 py-2 rounded-xl border border-[#E2E8E4] bg-[#FAFBF9] focus:bg-white focus:border-emerald-600 focus:outline-none text-xs sm:text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search query"
                onClick={() => {
                  setSearchQuery('');
                  setSearchResults([]);
                  setShowDropdown(false);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#4A5D54] hover:text-[#0E1F17] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={handleSearch}
            disabled={searching}
            className="px-3.5 py-2 rounded-xl bg-[#0E1F17] hover:bg-emerald-800 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 shrink-0"
          >
            {searching ? 'Searching...' : 'Search'}
          </button>
        </div>

        {/* Explicit Search Results Dropdown */}
        {showDropdown && searchResults.length > 0 && (
          <div className="absolute left-0 right-0 mt-1.5 z-[500] bg-white border border-[#E2E8E4] rounded-xl shadow-xl overflow-hidden max-h-60 overflow-y-auto">
            {searchResults.map((item, idx) => (
              <button
                key={`${item.latitude}-${item.longitude}-${idx}`}
                type="button"
                onClick={() => handleSelectSearchResult(item)}
                className="w-full text-left px-3.5 py-2.5 hover:bg-emerald-50/70 border-b border-[#E2E8E4]/60 last:border-b-0 flex items-start gap-2.5 cursor-pointer"
              >
                <MapPin className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-[#0E1F17] truncate">{item.shortLabel}</div>
                  <div className="text-[11px] text-[#4A5D54] line-clamp-1">{item.displayName}</div>
                </div>
                {item.type && (
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0 capitalize">
                    {item.type.replaceAll('_', ' ')}
                  </span>
                )}
              </button>
            ))}
            <div className="px-3 py-1.5 bg-[#FAFBF9] text-[10px] text-[#4A5D54] border-t border-[#E2E8E4]">
              {searchAttribution || '© OpenStreetMap contributors'}
            </div>
          </div>
        )}
      </div>

      {/* Action Buttons: GPS Current Location / Swap / Clear */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={locating}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100/80 text-emerald-900 text-xs font-semibold cursor-pointer disabled:opacity-60"
        >
          {locating ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <LocateFixed className="w-3.5 h-3.5" />
          )}
          <span>{locating ? 'Locating...' : 'Use My Current Location'}</span>
        </button>

        {isRoute && (
          <button
            type="button"
            onClick={handleSwapLocations}
            disabled={!origin && !destination}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8E4] bg-white hover:bg-slate-50 text-[#0E1F17] text-xs font-semibold cursor-pointer disabled:opacity-40"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-emerald-700" />
            <span>Swap Locations</span>
          </button>
        )}

        {(isRoute ? origin || destination : value) && (
          <button
            type="button"
            onClick={handleClearLocations}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8E4] bg-white hover:bg-rose-50 text-[#4A5D54] hover:text-rose-700 text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {(searchFeedback || geoError || reverseNote || routePreviewError) && (
        <div
          role="alert"
          className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex flex-wrap items-start justify-between gap-2"
        >
          <div className="flex items-start gap-2 flex-1 min-w-[200px]">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>{routePreviewError || geoError || searchFeedback || reverseNote}</span>
          </div>
          {coarseCandidate && (
            <button
              type="button"
              onClick={handleConfirmCoarseLocation}
              className="px-2.5 py-1 rounded-lg bg-amber-900 text-white text-[11px] font-semibold hover:bg-amber-800 cursor-pointer shrink-0"
            >
              Use Approximate Spot Anyway
            </button>
          )}
        </div>
      )}

      {!geoError && geoNotice && (
        <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-950 flex items-center gap-2">
          <LocateFixed className="w-4 h-4 text-sky-700 shrink-0" />
          <span>{geoNotice}</span>
        </div>
      )}
    </div>
  );

  if (!isRoute) {
    return (
      <div className="space-y-3">
        {searchAndGpsBar}
        <div>
          <label className="block text-xs font-semibold text-[#0E1F17] mb-1">
            {addressLabel}{' '}
            {reverseBusy && <span className="text-[11px] font-normal text-[#4A5D54]">(looking up street...)</span>}
          </label>
          <input
            type="text"
            required={addressRequired}
            value={value?.address || ''}
            onChange={(e) => {
              const nextAddr = e.target.value;
              if (value) {
                onChange?.({ ...value, address: nextAddr });
              } else {
                onChange?.({ address: nextAddr, latitude: DEFAULT_CENTER[0], longitude: DEFAULT_CENTER[1] });
              }
            }}
            placeholder={addressPlaceholder}
            className="w-full px-3 py-2 rounded-xl border border-[#E2E8E4] text-sm bg-white focus:border-emerald-600 focus:outline-none"
          />
        </div>
        {mapCanvas}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Desktop Right / Mobile Top: Interactive Route Map */}
      <div className="order-1 lg:order-2 lg:col-span-7">{mapCanvas}</div>

      {/* Desktop Left / Mobile Bottom: Search, Start & Destination Inputs, Summary & Form Controls */}
      <div className="order-2 lg:order-1 lg:col-span-5 space-y-4">
        {searchAndGpsBar}

        {/* Readable Starting Location & Destination Fields (no raw lat/lng fields) */}
        <div className="space-y-3 pt-1">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="route-origin-address"
                className="text-xs font-semibold text-[#0E1F17] flex items-center gap-1.5"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-600" />
                <span>Starting Location</span>
              </label>
              {origin && (
                <span className="text-[10px] font-semibold text-emerald-700">Pinned on map</span>
              )}
            </div>
            <input
              id="route-origin-address"
              type="text"
              value={origin?.address || ''}
              onFocus={() => setActiveTarget('origin')}
              onChange={(e) => {
                if (origin) {
                  onOriginChange?.({ ...origin, address: e.target.value });
                }
              }}
              readOnly={!origin}
              placeholder="Click map or search to set starting location"
              className={`w-full px-3 py-2 rounded-xl border text-sm transition-colors ${
                origin
                  ? 'bg-white border-[#E2E8E4] text-[#0E1F17] focus:border-emerald-600 focus:outline-none'
                  : 'bg-[#FAFBF9] border-dashed border-[#CBD5CE] text-[#4A5D54] cursor-pointer'
              }`}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="route-destination-address"
                className="text-xs font-semibold text-[#0E1F17] flex items-center gap-1.5"
              >
                <span className="w-2 h-2 rounded-full bg-rose-600" />
                <span>Destination Location</span>
              </label>
              {destination && (
                <span className="text-[10px] font-semibold text-rose-700">Pinned on map</span>
              )}
            </div>
            <input
              id="route-destination-address"
              type="text"
              value={destination?.address || ''}
              onFocus={() => setActiveTarget('destination')}
              onChange={(e) => {
                if (destination) {
                  onDestinationChange?.({ ...destination, address: e.target.value });
                }
              }}
              readOnly={!destination}
              placeholder="Click map or search to set destination"
              className={`w-full px-3 py-2 rounded-xl border text-sm transition-colors ${
                destination
                  ? 'bg-white border-[#E2E8E4] text-[#0E1F17] focus:border-rose-500 focus:outline-none'
                  : 'bg-[#FAFBF9] border-dashed border-[#CBD5CE] text-[#4A5D54] cursor-pointer'
              }`}
            />
          </div>

          {reverseBusy && (
            <div className="text-[11px] text-[#4A5D54] flex items-center gap-1.5">
              <Navigation className="w-3 h-3 animate-pulse text-emerald-700" />
              <span>Resolving street address for moved pin...</span>
            </div>
          )}
        </div>

        {children}
      </div>
    </div>
  );
};
