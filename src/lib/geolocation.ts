/**
 * Geolocation utility for Auralith.
 * Wraps navigator.geolocation with TypeScript types, error handling,
 * and fallback to IP-based location.
 */

export interface GeoPosition {
  lat: number;
  lng: number;
  accuracy: number; // meters
  timestamp: number;
  source: 'gps' | 'network' | 'ip_fallback' | 'manual';
}

export type GeoError = {
  code: 'PERMISSION_DENIED' | 'POSITION_UNAVAILABLE' | 'TIMEOUT' | 'NOT_SUPPORTED';
  message: string;
};

/**
 * Get the user's current position using the Geolocation API.
 * Falls back to IP-based geolocation if GPS is unavailable.
 */
export async function getCurrentPosition(
  options?: PositionOptions
): Promise<GeoPosition> {
  // Check if Geolocation API is available
  if (!navigator.geolocation) {
    console.warn('[Geolocation] API not available, trying IP fallback');
    return getIPFallbackPosition();
  }

  try {
    const position = await new Promise<GeolocationPosition>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 30000,
        ...options,
      });
    });

    return {
      lat: position.coords.latitude,
      lng: position.coords.longitude,
      accuracy: position.coords.accuracy,
      timestamp: position.timestamp,
      source: position.coords.accuracy < 100 ? 'gps' : 'network',
    };
  } catch (error) {
    const geoError = error as GeolocationPositionError;
    console.warn(`[Geolocation] Failed (code ${geoError.code}): ${geoError.message}`);
    
    // Try IP fallback
    return getIPFallbackPosition();
  }
}

/**
 * Watch the user's position continuously.
 * Returns a cleanup function to stop watching.
 */
export function watchPosition(
  onPosition: (pos: GeoPosition) => void,
  onError?: (err: GeoError) => void
): () => void {
  if (!navigator.geolocation) {
    onError?.({
      code: 'NOT_SUPPORTED',
      message: 'Geolocation is not supported by this browser',
    });
    return () => {};
  }

  const watchId = navigator.geolocation.watchPosition(
    (position) => {
      onPosition({
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracy: position.coords.accuracy,
        timestamp: position.timestamp,
        source: position.coords.accuracy < 100 ? 'gps' : 'network',
      });
    },
    (error) => {
      const codeMap: Record<number, GeoError['code']> = {
        1: 'PERMISSION_DENIED',
        2: 'POSITION_UNAVAILABLE',
        3: 'TIMEOUT',
      };
      onError?.({
        code: codeMap[error.code] || 'POSITION_UNAVAILABLE',
        message: error.message,
      });
    },
    {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 5000,
    }
  );

  return () => navigator.geolocation.clearWatch(watchId);
}

/**
 * IP-based fallback using free API.
 * Less accurate (~city-level) but works without GPS permission.
 */
async function getIPFallbackPosition(): Promise<GeoPosition> {
  try {
    const response = await fetch('https://ipapi.co/json/', { 
      signal: AbortSignal.timeout(5000) 
    });
    
    if (!response.ok) throw new Error('IP geolocation failed');
    
    const data = await response.json();
    
    return {
      lat: data.latitude,
      lng: data.longitude,
      accuracy: 5000, // ~5km city-level accuracy
      timestamp: Date.now(),
      source: 'ip_fallback',
    };
  } catch {
    // Final fallback: Pune city center (since our primary data is Pune)
    console.warn('[Geolocation] All methods failed, using default Pune coordinates');
    return {
      lat: 18.5204,
      lng: 73.8567,
      accuracy: 50000,
      timestamp: Date.now(),
      source: 'manual',
    };
  }
}

/**
 * Calculate Haversine distance between two points in kilometers.
 * Used for offline nearest-shelter calculations.
 */
export function haversineDistance(
  lat1: number, lng1: number,
  lat2: number, lng2: number
): number {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(deg: number): number {
  return deg * (Math.PI / 180);
}

/**
 * Format distance for display.
 */
export function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

/**
 * Estimate travel time based on distance and mode.
 * Rough estimates for disaster conditions (slower than normal).
 */
export function estimateTravelTime(
  distanceKm: number,
  mode: 'walk' | 'drive' = 'walk'
): string {
  // Disaster conditions: walking ~3 km/h, driving ~15 km/h (vs normal 5/40)
  const speedKmH = mode === 'walk' ? 3 : 15;
  const hours = distanceKm / speedKmH;
  const minutes = Math.round(hours * 60);

  if (minutes < 60) return `~${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `~${h}h ${m}m`;
}
