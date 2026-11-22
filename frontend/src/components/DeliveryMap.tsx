import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';

// Custom Map FitBounds controller
interface FitBoundsProps {
  points: [number, number][];
}

const FitBounds: React.FC<FitBoundsProps> = ({ points }) => {
  const map = useMap();

  useEffect(() => {
    if (points && points.length > 0) {
      const bounds = L.latLngBounds(points.map((p) => [p[0], p[1]]));
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
    }
  }, [points, map]);

  return null;
};

// Create custom colored DivIcons to prevent missing asset issues with Leaflet in bundlers
const createColoredIcon = (colorBg: string, label: string) => {
  return L.divIcon({
    className: 'custom-leaflet-pin',
    html: `
      <div style="
        background: ${colorBg};
        color: white;
        font-weight: 800;
        font-size: 11px;
        padding: 5px 8px;
        border-radius: 9999px;
        box-shadow: 0 4px 6px -1px rgba(0,0,0,0.2), 0 2px 4px -2px rgba(0,0,0,0.2);
        border: 2px solid white;
        white-space: nowrap;
        display: flex;
        align-items: center;
        gap: 4px;
        transform: translate(-50%, -50%);
      ">
        <span style="display:inline-block; width:6px; height:6px; border-radius:50%; background:white;"></span>
        ${label}
      </div>
    `,
    iconSize: [40, 24],
    iconAnchor: [20, 12],
  });
};

const commuterIcon = L.divIcon({
  className: 'custom-commuter-pin',
  html: `
    <div style="
      background: #7c3aed;
      color: white;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 0 0 6px rgba(124, 58, 237, 0.25), 0 4px 10px rgba(0,0,0,0.3);
      border: 2px solid white;
      transform: translate(-50%, -50%);
      font-size: 14px;
    ">
      🚲
    </div>
  `,
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

export interface DeliveryMapProps {
  origin?: { lat: number; lng: number; label?: string };
  destination?: { lat: number; lng: number; label?: string };
  pickup?: { lat: number; lng: number; label?: string };
  drop?: { lat: number; lng: number; label?: string };
  commuterLocation?: { lat: number; lng: number; label?: string };
  routePoints?: [number, number][];
  corridorRadiusMeters?: number;
  height?: string;
}

export const DeliveryMap: React.FC<DeliveryMapProps> = ({
  origin,
  destination,
  pickup,
  drop,
  commuterLocation,
  routePoints = [],
  corridorRadiusMeters = 3000,
  height = '400px',
}) => {
  // Aggregate coordinates for fitBounds
  const boundsPoints: [number, number][] = [];
  if (origin) boundsPoints.push([origin.lat, origin.lng]);
  if (destination) boundsPoints.push([destination.lat, destination.lng]);
  if (pickup) boundsPoints.push([pickup.lat, pickup.lng]);
  if (drop) boundsPoints.push([drop.lat, drop.lng]);
  if (commuterLocation) boundsPoints.push([commuterLocation.lat, commuterLocation.lng]);
  if (routePoints.length > 0) boundsPoints.push(...routePoints);

  const defaultCenter: [number, number] =
    boundsPoints.length > 0 ? boundsPoints[0] : [12.9716, 77.5946];

  return (
    <div style={{ height }} className="w-full rounded-2xl overflow-hidden border border-slate-200 shadow-inner relative z-0">
      <MapContainer
        center={defaultCenter}
        zoom={12}
        scrollWheelZoom={false}
        className="w-full h-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <FitBounds points={boundsPoints} />

        {/* Route Corridor Buffer (Circle around origin & destination or route points) */}
        {origin && corridorRadiusMeters > 0 && (
          <Circle
            center={[origin.lat, origin.lng]}
            radius={corridorRadiusMeters}
            pathOptions={{ color: '#8b5cf6', fillColor: '#a78bfa', fillOpacity: 0.1, weight: 1, dashArray: '4, 4' }}
          />
        )}

        {/* Polylines */}
        {routePoints.length > 1 && (
          <Polyline
            positions={routePoints}
            pathOptions={{ color: '#059669', weight: 4, opacity: 0.8 }}
          />
        )}

        {/* Waypoints line if routePoints empty but we have origin/dest/pickup/drop */}
        {routePoints.length === 0 && origin && destination && (
          <Polyline
            positions={[
              [origin.lat, origin.lng],
              ...(pickup ? [[pickup.lat, pickup.lng] as [number, number]] : []),
              ...(drop ? [[drop.lat, drop.lng] as [number, number]] : []),
              [destination.lat, destination.lng],
            ]}
            pathOptions={{ color: '#6366f1', weight: 3, dashArray: '6, 6', opacity: 0.7 }}
          />
        )}

        {/* Markers */}
        {origin && (
          <Marker position={[origin.lat, origin.lng]} icon={createColoredIcon('#10b981', origin.label || 'Origin')}>
            <Popup>Origin: {origin.label || `${origin.lat}, ${origin.lng}`}</Popup>
          </Marker>
        )}

        {destination && (
          <Marker position={[destination.lat, destination.lng]} icon={createColoredIcon('#ef4444', destination.label || 'Destination')}>
            <Popup>Destination: {destination.label || `${destination.lat}, ${destination.lng}`}</Popup>
          </Marker>
        )}

        {pickup && (
          <Marker position={[pickup.lat, pickup.lng]} icon={createColoredIcon('#2563eb', pickup.label || 'Pickup Store')}>
            <Popup>Pickup Location: {pickup.label || `${pickup.lat}, ${pickup.lng}`}</Popup>
          </Marker>
        )}

        {drop && (
          <Marker position={[drop.lat, drop.lng]} icon={createColoredIcon('#f59e0b', drop.label || 'Drop Destination')}>
            <Popup>Drop Location: {drop.label || `${drop.lat}, ${drop.lng}`}</Popup>
          </Marker>
        )}

        {commuterLocation && (
          <Marker position={[commuterLocation.lat, commuterLocation.lng]} icon={commuterIcon}>
            <Popup>Live Commuter GPS: {commuterLocation.label || 'Traveling along route'}</Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
};

export default DeliveryMap;
