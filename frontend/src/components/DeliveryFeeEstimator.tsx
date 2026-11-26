import React, { useState } from 'react';
import { apiClient } from '../api/client';
import { PackageTier } from '../types';
import { Calculator, Clock, Navigation, Info, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export interface LocalSpot {
  id: string;
  label: string;
  lat: number;
  lng: number;
}

export const BENGALURU_DEMO_SPOTS: LocalSpot[] = [
  { id: 'mg-road', label: 'MG Road Metro', lat: 12.9756, lng: 77.6066 },
  { id: 'indiranagar', label: 'Indiranagar 100ft Rd', lat: 12.9719, lng: 77.6412 },
  { id: 'koramangala', label: 'Koramangala 4th Block', lat: 12.9352, lng: 77.6245 },
  { id: 'hsr', label: 'HSR Layout Sector 1', lat: 12.9116, lng: 77.6389 },
  { id: 'bellandur', label: 'Bellandur EcoSpace', lat: 12.9260, lng: 77.6762 },
  { id: 'whitefield', label: 'Whitefield ITPL', lat: 12.9863, lng: 77.7380 },
  { id: 'jayanagar', label: 'Jayanagar 4th Block', lat: 12.9298, lng: 77.5841 },
  { id: 'malleshwaram', label: 'Malleshwaram 8th Cross', lat: 13.0031, lng: 77.5701 },
];

interface EstimateResult {
  distanceKm: number;
  estimatedTransitMinutes: number;
  routingSource: string;
  routingNote: string;
  packageTier: PackageTier;
  baseFee: number;
  distanceFee: number;
  tierSurcharge: number;
  suggestedDeliveryBounty: number;
  minimumAllowedFee: number;
}

const haversineKm = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

export const DeliveryFeeEstimator: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const [pickupId, setPickupId] = useState<string>('indiranagar');
  const [dropId, setDropId] = useState<string>('koramangala');
  const [tier, setTier] = useState<PackageTier>('BACKPACK');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<EstimateResult>(() => ({
    distanceKm: 5.4,
    estimatedTransitMinutes: 16.5,
    routingSource: 'ROAD_FACTOR_ESTIMATE',
    routingNote: 'Select "Calculate Estimate" to query backend OSRM / PostGIS estimator.',
    packageTier: 'BACKPACK',
    baseFee: 20,
    distanceFee: 27,
    tierSurcharge: 0,
    suggestedDeliveryBounty: 47,
    minimumAllowedFee: 10,
  }));

  const handleCalculate = async (e: React.FormEvent) => {
    e.preventDefault();
    const pickup = BENGALURU_DEMO_SPOTS.find((s) => s.id === pickupId) || BENGALURU_DEMO_SPOTS[1];
    const drop = BENGALURU_DEMO_SPOTS.find((s) => s.id === dropId) || BENGALURU_DEMO_SPOTS[2];

    setLoading(true);
    try {
      const res = await apiClient.post<EstimateResult>('/api/public/estimate-fee', {
        pickupLatitude: pickup.lat,
        pickupLongitude: pickup.lng,
        dropLatitude: drop.lat,
        dropLongitude: drop.lng,
        packageTier: tier,
      });
      if (res.data) {
        setResult(res.data);
      }
    } catch {
      // Offline client-side heuristic explicitly flagged as estimate
      const rawKm = Math.max(0.4, haversineKm(pickup.lat, pickup.lng, drop.lat, drop.lng) * 1.3);
      const roundedKm = Math.round(rawKm * 100) / 100;
      const minutes = Math.max(4, Math.round((roundedKm / 25) * 60 * 10) / 10);
      const distFee = Math.round(roundedKm * 5 * 100) / 100;
      const surcharge = tier === 'BACKPACK' ? 0 : tier === 'TWO_WHEELER_FOOTBOARD' ? 15 : 35;
      setResult({
        distanceKm: roundedKm,
        estimatedTransitMinutes: minutes,
        routingSource: 'CLIENT_ESTIMATE_OFFLINE',
        routingNote:
          'Backend server offline; showing 1.3x urban road-factor estimate rather than verified OSRM routing.',
        packageTier: tier,
        baseFee: 20,
        distanceFee: distFee,
        tierSurcharge: surcharge,
        suggestedDeliveryBounty: Math.round((20 + distFee + surcharge) * 100) / 100,
        minimumAllowedFee: 10,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white border border-[#E2E8E4] rounded-2xl shadow-sm overflow-hidden">
      <div className="p-6 border-b border-[#E2E8E4] flex items-center justify-between gap-4 bg-slate-50/70">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display font-bold text-lg text-[#0E1F17]">
              Interactive Delivery Bounty Estimator
            </h3>
            <p className="text-xs text-[#4A5D54]">
              Uses GullyDrop’s backend routing & pricing rules (demo Bengaluru reference spots)
            </p>
          </div>
        </div>
        <span className="text-[11px] font-medium px-2.5 py-1 rounded-md bg-white border border-[#E2E8E4] text-[#4A5D54]">
          Illustrative Tool
        </span>
      </div>

      <div className={`grid grid-cols-1 ${compact ? 'lg:grid-cols-2' : 'lg:grid-cols-12'} gap-6 p-6`}>
        <form onSubmit={handleCalculate} className={`${compact ? '' : 'lg:col-span-6'} space-y-4`}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="est-pickup" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Pickup Locality (Store)
              </label>
              <select
                id="est-pickup"
                value={pickupId}
                onChange={(e) => setPickupId(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#FAFBF9] border border-[#E2E8E4] rounded-lg text-sm font-medium text-[#0E1F17]"
              >
                {BENGALURU_DEMO_SPOTS.map((spot) => (
                  <option key={spot.id} value={spot.id}>
                    {spot.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="est-drop" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Drop Locality (Buyer)
              </label>
              <select
                id="est-drop"
                value={dropId}
                onChange={(e) => setDropId(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#FAFBF9] border border-[#E2E8E4] rounded-lg text-sm font-medium text-[#0E1F17]"
              >
                {BENGALURU_DEMO_SPOTS.map((spot) => (
                  <option key={spot.id} value={spot.id}>
                    {spot.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">
              Package Capacity Tier
            </span>
            <div className="grid grid-cols-3 gap-2">
              {([
                { id: 'BACKPACK', label: 'Backpack', sub: '+₹0' },
                { id: 'TWO_WHEELER_FOOTBOARD', label: 'Footboard', sub: '+₹15' },
                { id: 'CAR_TRUNK', label: 'Car Trunk', sub: '+₹35' },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTier(opt.id)}
                  className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    tier === opt.id
                      ? 'bg-emerald-50 border-emerald-600 text-emerald-900'
                      : 'bg-white border-[#E2E8E4] text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-xs font-semibold">{opt.label}</div>
                  <div className="text-[11px] text-[#4A5D54] tabular-nums">{opt.sub} tier fee</div>
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
          >
            {loading ? 'Calculating Route & Fee...' : 'Calculate Estimated Bounty'}
          </button>
        </form>

        {/* Breakdown Panel */}
        <div className={`${compact ? '' : 'lg:col-span-6'} bg-[#FAFBF9] border border-[#E2E8E4] rounded-xl p-5 flex flex-col justify-between space-y-4`}>
          <div>
            <div className="flex items-baseline justify-between border-b border-[#E2E8E4] pb-3">
              <div>
                <div className="text-xs font-medium text-[#4A5D54]">Suggested Commuter Bounty</div>
                <div className="text-3xl font-display font-bold text-[#0E1F17] tabular-nums mt-0.5">
                  ₹{result.suggestedDeliveryBounty.toFixed(2)}
                </div>
              </div>
              <div className="text-right text-xs text-[#4A5D54] space-y-1">
                <div className="flex items-center justify-end gap-1 font-medium text-[#0E1F17] tabular-nums">
                  <Navigation className="w-3.5 h-3.5 text-emerald-700" />
                  <span>{result.distanceKm} km route</span>
                </div>
                <div className="flex items-center justify-end gap-1 tabular-nums">
                  <Clock className="w-3.5 h-3.5 text-slate-500" />
                  <span>~{result.estimatedTransitMinutes} min transit</span>
                </div>
              </div>
            </div>

            <dl className="mt-3 space-y-1.5 text-xs">
              <div className="flex justify-between text-[#4A5D54]">
                <dt>Base pickup & handoff fee</dt>
                <dd className="font-semibold text-[#0E1F17] tabular-nums">₹{result.baseFee.toFixed(2)}</dd>
              </div>
              <div className="flex justify-between text-[#4A5D54]">
                <dt>Corridor distance (₹5.00/km)</dt>
                <dd className="font-semibold text-[#0E1F17] tabular-nums">₹{result.distanceFee.toFixed(2)}</dd>
              </div>
              <div className="flex justify-between text-[#4A5D54]">
                <dt>Vehicle tier adjustment</dt>
                <dd className="font-semibold text-[#0E1F17] tabular-nums">₹{result.tierSurcharge.toFixed(2)}</dd>
              </div>
            </dl>
          </div>

          <div className="pt-3 border-t border-[#E2E8E4] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[#4A5D54]">
            <span className="flex items-start gap-1.5">
              <Info className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
              <span>{result.routingNote}</span>
            </span>
            <Link to="/register" className="text-emerald-700 font-semibold inline-flex items-center gap-1 shrink-0 hover:underline">
              Place Order <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
