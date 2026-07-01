/**
 * Emergency Map — Core map component for Auralith.
 * 
 * Features:
 * - User location tracking with accuracy circle
 * - Color-coded rescue center markers
 * - SOS signal markers (pulsing for active)
 * - Blocked route overlays
 * - Evacuation route polylines
 * - City switching
 */

import React, { useEffect, useMemo, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, Polyline, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useAppStore } from '@/store/useAppStore';
import { cityCoordinates, getCenterTypeInfo } from '@/data/rescueCenters';
import { formatDistance, haversineDistance, estimateTravelTime } from '@/lib/geolocation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Navigation } from 'lucide-react';

// Fix Leaflet default marker icon issue in bundlers
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

const DefaultIcon = L.icon({
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});
L.Marker.prototype.options.icon = DefaultIcon;

// Custom icon factory for rescue center types
function createCenterIcon(type: string): L.DivIcon {
  const info = getCenterTypeInfo(type as any);
  return L.divIcon({
    html: `<div style="
      background: ${info.color};
      color: white;
      border-radius: 50%;
      width: 32px;
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 16px;
      border: 2px solid white;
      box-shadow: 0 2px 8px rgba(0,0,0,0.3);
    ">${info.emoji}</div>`,
    className: '',
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -20],
  });
}

// SOS signal icon
function createSOSIcon(severity: string): L.DivIcon {
  const colors: Record<string, string> = {
    critical: '#dc2626',
    high: '#ea580c',
    medium: '#eab308',
    low: '#3b82f6',
  };
  return L.divIcon({
    html: `<div style="
      background: ${colors[severity] || '#dc2626'};
      color: white;
      border-radius: 50%;
      width: 24px;
      height: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 12px;
      font-weight: bold;
      border: 2px solid white;
      box-shadow: 0 0 12px ${colors[severity] || '#dc2626'}80;
      animation: pulse 2s ease-in-out infinite;
    ">!</div>`,
    className: '',
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -16],
  });
}

// User location icon
const userIcon = L.divIcon({
  html: `<div style="
    background: #3b82f6;
    border-radius: 50%;
    width: 16px;
    height: 16px;
    border: 3px solid white;
    box-shadow: 0 0 0 3px #3b82f680, 0 2px 8px rgba(0,0,0,0.3);
  "></div>`,
  className: '',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

// Map view updater component
const MapViewUpdater: React.FC<{ center: [number, number]; zoom: number }> = ({ center, zoom }) => {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, zoom, { duration: 1.5 });
  }, [center, zoom, map]);
  return null;
};

interface EmergencyMapProps {
  showSOS?: boolean;
  showRoute?: boolean;
  routeGeometry?: [number, number][];
  height?: string;
  onCenterSelect?: (centerId: string) => void;
}

const EmergencyMap: React.FC<EmergencyMapProps> = ({
  showSOS = true,
  showRoute = false,
  routeGeometry,
  height = '400px',
  onCenterSelect,
}) => {
  const {
    userPosition,
    selectedCity,
    rescueCenters,
    sosSignals,
    blockedRoutes,
    setActiveRoute,
  } = useAppStore();

  const mapRef = useRef<L.Map | null>(null);

  const cityConfig = cityCoordinates[selectedCity] || cityCoordinates['Pune'];
  const center: [number, number] = [cityConfig.lat, cityConfig.lng];
  const zoom = cityConfig.zoom;

  // Filter centers for selected city, or show all nearby
  const visibleCenters = useMemo(() => {
    const cityCenters = rescueCenters.filter(c => c.city === selectedCity);
    if (cityCenters.length > 0) return cityCenters;
    return rescueCenters; // show all if no city match
  }, [rescueCenters, selectedCity]);

  // Filter SOS signals near selected city
  const visibleSOS = useMemo(() => {
    if (!showSOS) return [];
    return sosSignals.filter(s => {
      const dist = haversineDistance(s.lat, s.lng, cityConfig.lat, cityConfig.lng);
      return dist < 50; // within 50km of city center
    });
  }, [sosSignals, showSOS, cityConfig]);

  return (
    <MapContainer
      center={center}
      zoom={zoom}
      style={{ height, width: '100%', borderRadius: '12px' }}
      ref={mapRef}
    >
      <MapViewUpdater center={center} zoom={zoom} />

      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      />

      {/* User location */}
      {userPosition && (
        <>
          <Marker position={[userPosition.lat, userPosition.lng]} icon={userIcon}>
            <Popup>
              <div className="text-sm">
                <p className="font-bold">📍 Your Location</p>
                <p>Accuracy: {Math.round(userPosition.accuracy)}m</p>
                <p className="text-xs text-gray-500">
                  Source: {userPosition.source}
                </p>
              </div>
            </Popup>
          </Marker>
          {/* Accuracy circle */}
          <Circle
            center={[userPosition.lat, userPosition.lng]}
            radius={userPosition.accuracy}
            pathOptions={{
              color: '#3b82f6',
              fillColor: '#3b82f6',
              fillOpacity: 0.1,
              weight: 1,
            }}
          />
        </>
      )}

      {/* Rescue center markers */}
      {visibleCenters.map((center) => {
        const distance = userPosition
          ? haversineDistance(userPosition.lat, userPosition.lng, center.lat, center.lng)
          : null;
        const occupancyPct = Math.round((center.currentOccupancy / center.capacity) * 100);
        const typeInfo = getCenterTypeInfo(center.type);

        return (
          <Marker
            key={center.id}
            position={[center.lat, center.lng]}
            icon={createCenterIcon(center.type)}
          >
            <Popup>
              <div className="min-w-48 text-sm space-y-2">
                <p className="font-bold text-base">{typeInfo.emoji} {center.name}</p>
                <p className="text-gray-600">{center.address}</p>
                
                <div className="flex gap-2 flex-wrap">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                    center.status === 'active' ? 'bg-green-100 text-green-700' :
                    center.status === 'full' ? 'bg-red-100 text-red-700' :
                    'bg-gray-100 text-gray-700'
                  }`}>
                    {center.status.toUpperCase()}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                    occupancyPct > 90 ? 'bg-red-100 text-red-700' :
                    occupancyPct > 70 ? 'bg-yellow-100 text-yellow-700' :
                    'bg-green-100 text-green-700'
                  }`}>
                    {occupancyPct}% full ({center.currentOccupancy}/{center.capacity})
                  </span>
                </div>

                {distance !== null && (
                  <p className="text-gray-600">
                    📏 {formatDistance(distance)} away
                    · 🚶 {estimateTravelTime(distance, 'walk')}
                    · 🚗 {estimateTravelTime(distance, 'drive')}
                  </p>
                )}

                <p className="text-gray-600">📞 {center.phone}</p>

                {onCenterSelect && (
                  <button
                    onClick={() => {
                      onCenterSelect(center.id);
                      setActiveRoute({
                        toLat: center.lat,
                        toLng: center.lng,
                        centerId: center.id,
                      });
                    }}
                    className="w-full mt-1 px-3 py-1.5 bg-blue-600 text-white rounded text-xs font-medium hover:bg-blue-700 transition-colors flex items-center justify-center gap-1"
                  >
                    <span>🧭</span> Get Directions
                  </button>
                )}
              </div>
            </Popup>
          </Marker>
        );
      })}

      {/* SOS signal markers */}
      {visibleSOS.map((sos) => (
        <Marker
          key={sos.id}
          position={[sos.lat, sos.lng]}
          icon={createSOSIcon(sos.severity)}
        >
          <Popup>
            <div className="min-w-44 text-sm space-y-1">
              <p className="font-bold text-red-600">🆘 SOS Signal</p>
              {sos.userName && <p className="font-medium">{sos.userName}</p>}
              <p>{sos.message}</p>
              <div className="flex gap-2">
                <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                  sos.severity === 'critical' ? 'bg-red-100 text-red-700' :
                  sos.severity === 'high' ? 'bg-orange-100 text-orange-700' :
                  'bg-yellow-100 text-yellow-700'
                }`}>
                  {sos.severity.toUpperCase()}
                </span>
                <span className="px-2 py-0.5 rounded text-xs bg-gray-100">
                  👥 {sos.familySize} people
                </span>
              </div>
              {sos.specialNeeds && (
                <p className="text-xs text-orange-600">⚠️ {sos.specialNeeds}</p>
              )}
              <p className="text-xs text-gray-400">
                {new Date(sos.createdAt).toLocaleTimeString()}
              </p>
            </div>
          </Popup>
        </Marker>
      ))}

      {/* Blocked routes */}
      {blockedRoutes.map((route) => (
        <React.Fragment key={route.id}>
          <Polyline
            positions={[
              [route.startLat, route.startLng],
              [route.endLat, route.endLng],
            ]}
            pathOptions={{
              color: route.severity === 'flooded' ? '#dc2626' :
                     route.severity === 'blocked' ? '#f97316' : '#eab308',
              weight: 6,
              opacity: 0.8,
              dashArray: route.severity === 'slow' ? '10 10' : undefined,
            }}
          />
          <Circle
            center={[
              (route.startLat + route.endLat) / 2,
              (route.startLng + route.endLng) / 2,
            ]}
            radius={200}
            pathOptions={{
              color: '#dc262640',
              fillColor: '#dc262620',
              fillOpacity: 0.3,
              weight: 1,
            }}
          />
        </React.Fragment>
      ))}

      {/* Active evacuation route */}
      {showRoute && routeGeometry && routeGeometry.length > 0 && (
        <Polyline
          positions={routeGeometry}
          pathOptions={{
            color: '#16a34a',
            weight: 5,
            opacity: 0.9,
          }}
        />
      )}
    </MapContainer>
  );
};

export default EmergencyMap;
