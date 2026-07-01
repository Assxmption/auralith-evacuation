/**
 * Pathfinding & Routing for Auralith.
 * 
 * Uses OSRM (Open Source Routing Machine) for real road-network routing
 * when online, with Haversine straight-line fallback when offline.
 */

import { haversineDistance } from './geolocation';
import { blockedRoutes, type BlockedRoute } from '@/data/rescueCenters';

export interface RouteResult {
  distance: number;       // km
  duration: number;       // seconds
  geometry: [number, number][]; // [lat, lng] polyline points
  source: 'osrm' | 'haversine_fallback';
  warnings: string[];
}

const OSRM_BASE = import.meta.env.VITE_OSRM_API_URL || 'https://router.project-osrm.org';

/**
 * Get a driving route between two points using OSRM.
 * Falls back to Haversine straight-line if OSRM is unavailable.
 */
export async function getRoute(
  fromLat: number, fromLng: number,
  toLat: number, toLng: number,
  avoidBlocked: boolean = true
): Promise<RouteResult> {
  const warnings: string[] = [];

  // Check if route passes through blocked areas
  if (avoidBlocked) {
    const blockedOnRoute = findBlockedRouteNearPath(fromLat, fromLng, toLat, toLng);
    if (blockedOnRoute.length > 0) {
      warnings.push(
        ...blockedOnRoute.map(b => `⚠️ ${b.reason} (${b.severity})`)
      );
    }
  }

  try {
    // OSRM expects coordinates as lng,lat (not lat,lng)
    const url = `${OSRM_BASE}/route/v1/driving/${fromLng},${fromLat};${toLng},${toLat}?overview=full&geometries=geojson&steps=true`;
    
    const response = await fetch(url, { 
      signal: AbortSignal.timeout(8000) 
    });

    if (!response.ok) throw new Error(`OSRM returned ${response.status}`);

    const data = await response.json();

    if (data.code !== 'Ok' || !data.routes?.length) {
      throw new Error('No route found');
    }

    const route = data.routes[0];
    
    // Convert GeoJSON coordinates [lng, lat] to [lat, lng] for Leaflet
    const geometry: [number, number][] = route.geometry.coordinates.map(
      (coord: [number, number]) => [coord[1], coord[0]]
    );

    return {
      distance: route.distance / 1000, // meters → km
      duration: route.duration,         // seconds
      geometry,
      source: 'osrm',
      warnings,
    };
  } catch (error) {
    console.warn('[Routing] OSRM failed, using Haversine fallback:', error);
    return getHaversineFallbackRoute(fromLat, fromLng, toLat, toLng, warnings);
  }
}

/**
 * Get routes to multiple destinations and sort by distance.
 * Useful for finding the nearest shelter.
 */
export async function getRoutesToMultiple(
  fromLat: number, fromLng: number,
  destinations: { lat: number; lng: number; id: string }[]
): Promise<{ id: string; route: RouteResult }[]> {
  // First, sort by Haversine to prioritize closer destinations
  const sorted = destinations
    .map(d => ({
      ...d,
      straightLineKm: haversineDistance(fromLat, fromLng, d.lat, d.lng),
    }))
    .sort((a, b) => a.straightLineKm - b.straightLineKm)
    .slice(0, 5); // Only route to top 5 nearest

  // Fetch routes in parallel
  const results = await Promise.all(
    sorted.map(async (dest) => {
      const route = await getRoute(fromLat, fromLng, dest.lat, dest.lng);
      return { id: dest.id, route };
    })
  );

  // Sort by actual route distance
  return results.sort((a, b) => a.route.distance - b.route.distance);
}

/**
 * Haversine fallback: generates a straight-line "route" with estimated time.
 */
function getHaversineFallbackRoute(
  fromLat: number, fromLng: number,
  toLat: number, toLng: number,
  existingWarnings: string[]
): RouteResult {
  const distance = haversineDistance(fromLat, fromLng, toLat, toLng);
  
  // Generate intermediate points for a smooth line
  const steps = Math.max(10, Math.round(distance * 5));
  const geometry: [number, number][] = [];
  
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    geometry.push([
      fromLat + t * (toLat - fromLat),
      fromLng + t * (toLng - fromLng),
    ]);
  }

  // Rough estimate: disaster driving speed ~15 km/h, add 30% road factor
  const roadDistance = distance * 1.3;
  const duration = (roadDistance / 15) * 3600;

  return {
    distance: roadDistance,
    duration,
    geometry,
    source: 'haversine_fallback',
    warnings: [
      ...existingWarnings,
      '📡 Offline mode — showing approximate straight-line route',
    ],
  };
}

/**
 * Check if a path might pass near any blocked routes.
 * Uses a simple bounding-box intersection check.
 */
function findBlockedRouteNearPath(
  fromLat: number, fromLng: number,
  toLat: number, toLng: number,
  thresholdKm: number = 1
): BlockedRoute[] {
  return blockedRoutes.filter(blocked => {
    // Check if the blocked route's midpoint is near the straight-line path
    const midLat = (blocked.startLat + blocked.endLat) / 2;
    const midLng = (blocked.startLng + blocked.endLng) / 2;

    // Simple check: is the blocked point within the bounding box of the route?
    const minLat = Math.min(fromLat, toLat) - 0.01;
    const maxLat = Math.max(fromLat, toLat) + 0.01;
    const minLng = Math.min(fromLng, toLng) - 0.01;
    const maxLng = Math.max(fromLng, toLng) + 0.01;

    if (midLat < minLat || midLat > maxLat || midLng < minLng || midLng > maxLng) {
      return false;
    }

    // Also check distance from the blocked point to the path line
    const distToPath = pointToLineDistance(
      midLat, midLng,
      fromLat, fromLng,
      toLat, toLng
    );

    return distToPath < thresholdKm;
  });
}

/**
 * Distance from a point to a line segment (in km).
 */
function pointToLineDistance(
  pLat: number, pLng: number,
  aLat: number, aLng: number,
  bLat: number, bLng: number
): number {
  const dAB = haversineDistance(aLat, aLng, bLat, bLng);
  if (dAB === 0) return haversineDistance(pLat, pLng, aLat, aLng);

  const dAP = haversineDistance(aLat, aLng, pLat, pLng);
  const dBP = haversineDistance(bLat, bLng, pLat, pLng);

  // Use Heron's formula for area, then h = 2*area/base
  const s = (dAB + dAP + dBP) / 2;
  const areaSquared = s * (s - dAB) * (s - dAP) * (s - dBP);
  
  if (areaSquared <= 0) return Math.min(dAP, dBP);
  
  const area = Math.sqrt(areaSquared);
  return (2 * area) / dAB;
}
