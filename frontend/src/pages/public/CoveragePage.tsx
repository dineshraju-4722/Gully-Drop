import React, { useEffect, useState } from 'react';
import { PublicLayout } from '../../layouts/PublicLayout';
import { DeliveryMap } from '../../components/DeliveryMap';
import { apiClient } from '../../api/client';
import { MapPin, Info, Compass, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';

interface CoverageZone {
  id: string;
  city: string;
  corridorName: string;
  neighborhoods: string[];
  startLatitude: number;
  startLongitude: number;
  endLatitude: number;
  endLongitude: number;
  corridorRadiusMeters: number;
  statusLabel: string;
  demoZone: boolean;
}

const FALLBACK_DEMO_ZONES: CoverageZone[] = [
  {
    id: 'blr-east-central',
    city: 'Bengaluru (Reference Demo)',
    corridorName: 'MG Road — Indiranagar — Whitefield ITPL',
    neighborhoods: ['MG Road', 'Ulsoor', 'Indiranagar 100ft Rd', 'KR Puram', 'Whitefield ITPL'],
    startLatitude: 12.9756,
    startLongitude: 77.6066,
    endLatitude: 12.9863,
    endLongitude: 77.7380,
    corridorRadiusMeters: 3000,
    statusLabel: 'Illustrative Reference Corridor',
    demoZone: true,
  },
  {
    id: 'blr-south-tech',
    city: 'Bengaluru (Reference Demo)',
    corridorName: 'Jayanagar — Koramangala — Bellandur ORR',
    neighborhoods: ['Jayanagar 4th Block', 'BTM Layout', 'Koramangala', 'HSR Layout', 'Bellandur'],
    startLatitude: 12.9298,
    startLongitude: 77.5841,
    endLatitude: 12.9260,
    endLongitude: 77.6762,
    corridorRadiusMeters: 3000,
    statusLabel: 'Illustrative Reference Corridor',
    demoZone: true,
  },
];

export const CoveragePage: React.FC = () => {
  const [zones, setZones] = useState<CoverageZone[]>(FALLBACK_DEMO_ZONES);
  const [selectedId, setSelectedId] = useState<string>(FALLBACK_DEMO_ZONES[0].id);
  const [loadedLive, setLoadedLive] = useState<boolean>(false);

  useEffect(() => {
    let mounted = true;
    apiClient
      .get<any[]>('/api/public/coverage')
      .then((res) => {
        if (mounted && Array.isArray(res.data) && res.data.length > 0) {
          const normalized: CoverageZone[] = res.data.map((z) => ({
            ...z,
            neighborhoods: Array.isArray(z.neighborhoods)
              ? z.neighborhoods
              : typeof z.neighborhoods === 'string'
                ? z.neighborhoods.split(',').map((s: string) => s.trim()).filter(Boolean)
                : [],
            demoZone: Boolean(z.demoZone),
          }));
          setZones(normalized);
          setSelectedId(normalized[0].id);
          setLoadedLive(true);
        }
      })
      .catch(() => {
        // Keep clean offline fallback labeled as reference data
      });
    return () => {
      mounted = false;
    };
  }, []);

  const activeZone = zones.find((z) => z.id === selectedId) || zones[0];

  return (
    <PublicLayout>
      <section className="bg-white border-b border-[#E2E8E4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="max-w-3xl space-y-4">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-800">
              <Compass className="w-3.5 h-3.5" /> Illustrative Reference Corridors
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0E1F17]">
              Sample Urban Corridor Geometry
            </h1>
            <p className="text-base text-[#4A5D54] leading-relaxed">
              GullyDrop operates anywhere commuters travel and merchants list inventory using WGS 84 coordinates. The zones shown below are seeded demonstration corridors used to showcase PostGIS <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">ST_DWithin</code> spatial matching rather than commercial coverage promises.
            </p>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between text-xs text-[#4A5D54]">
            <span className="font-semibold uppercase tracking-wider">Reference Corridors</span>
            <span className="font-mono">
              {loadedLive ? 'Synced via /api/public/coverage' : 'Offline Reference Dataset'}
            </span>
          </div>

          {zones.map((zone) => {
            const isSelected = zone.id === activeZone.id;
            return (
              <button
                key={zone.id}
                type="button"
                onClick={() => setSelectedId(zone.id)}
                className={`w-full text-left p-5 rounded-2xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-white border-emerald-600 shadow-sm ring-2 ring-emerald-600/15'
                    : 'bg-white border-[#E2E8E4] hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                      {zone.city}
                    </span>
                    <h2 className="font-display text-base font-bold text-[#0E1F17] mt-1">
                      {zone.corridorName}
                    </h2>
                  </div>
                  <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700 shrink-0 tabular-nums">
                    ±{(zone.corridorRadiusMeters / 1000).toFixed(1)} km
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 mt-3">
                  {zone.neighborhoods.map((hood) => (
                    <span
                      key={hood}
                      className="text-xs px-2 py-0.5 rounded-md bg-[#FAFBF9] border border-[#E2E8E4] text-[#4A5D54]"
                    >
                      {hood}
                    </span>
                  ))}
                </div>

                <div className="mt-3 pt-3 border-t border-[#E2E8E4] flex items-center justify-between text-xs text-[#4A5D54]">
                  <span className="inline-flex items-center gap-1 text-emerald-800">
                    <CheckCircle2 className="w-3.5 h-3.5" /> {zone.statusLabel}
                  </span>
                  {zone.demoZone && <span className="font-mono text-amber-700">Demo Seed Data</span>}
                </div>
              </button>
            );
          })}

          <div className="bg-slate-50 border border-[#E2E8E4] rounded-xl p-4 flex items-start gap-3 text-xs text-[#4A5D54] leading-relaxed">
            <Info className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              Because spatial matching uses PostgreSQL PostGIS coordinates instead of hardcoded postal pin-code tables, merchants and commuters in any city can define custom corridors after registration.{' '}
              <Link to="/register" className="text-emerald-700 font-semibold hover:underline">
                Try creating a route
              </Link>
              .
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-[#E2E8E4] rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-700" />
              <h2 className="font-display text-base font-bold text-[#0E1F17]">
                {activeZone.corridorName}
              </h2>
            </div>
            <span className="font-mono text-xs text-[#4A5D54] tabular-nums">
              {activeZone.startLatitude.toFixed(4)}, {activeZone.startLongitude.toFixed(4)} →{' '}
              {activeZone.endLatitude.toFixed(4)}, {activeZone.endLongitude.toFixed(4)}
            </span>
          </div>

          <DeliveryMap
            origin={{
              lat: activeZone.startLatitude,
              lng: activeZone.startLongitude,
              label: activeZone.neighborhoods[0] || 'Corridor Start',
            }}
            destination={{
              lat: activeZone.endLatitude,
              lng: activeZone.endLongitude,
              label: activeZone.neighborhoods[activeZone.neighborhoods.length - 1] || 'Corridor End',
            }}
            routePoints={[
              [activeZone.startLatitude, activeZone.startLongitude],
              [activeZone.endLatitude, activeZone.endLongitude],
            ]}
            corridorRadiusMeters={activeZone.corridorRadiusMeters}
            height="420px"
          />

          <p className="text-xs text-[#4A5D54]">
            Interactive Leaflet viewport displaying the selected corridor origin, destination, and ±{(activeZone.corridorRadiusMeters / 1000).toFixed(1)} km PostGIS matching buffer radius.
          </p>
        </div>
      </section>
    </PublicLayout>
  );
};
