/**
 * NearestShelterFinder — Finds and displays nearest rescue centers
 * sorted by actual distance with route information.
 */

import React, { useEffect, useState, useMemo } from 'react';
import { Shield, Navigation, Phone, MapPin, Users, Clock, Loader2 } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { haversineDistance, formatDistance, estimateTravelTime, getCurrentPosition } from '@/lib/geolocation';
import { getCenterTypeInfo, type RescueCenter } from '@/data/rescueCenters';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface ShelterWithDistance extends RescueCenter {
  distance: number;
}

interface NearestShelterFinderProps {
  onNavigate?: (centerId: string) => void;
}

const NearestShelterFinder: React.FC<NearestShelterFinderProps> = ({ onNavigate }) => {
  const { userPosition, rescueCenters, setUserPosition, setActiveRoute } = useAppStore();
  const [isLocating, setIsLocating] = useState(false);
  const [filter, setFilter] = useState<string>('all');

  // Calculate distances and sort
  const sortedCenters: ShelterWithDistance[] = useMemo(() => {
    if (!userPosition) return [];

    return rescueCenters
      .filter(c => c.status === 'active' || c.status === 'preparing')
      .filter(c => filter === 'all' || c.type === filter)
      .map(c => ({
        ...c,
        distance: haversineDistance(userPosition.lat, userPosition.lng, c.lat, c.lng),
      }))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 8);
  }, [userPosition, rescueCenters, filter]);

  const handleLocate = async () => {
    setIsLocating(true);
    try {
      const pos = await getCurrentPosition();
      setUserPosition(pos);
    } catch (error) {
      console.error('Failed to get location:', error);
    }
    setIsLocating(false);
  };

  const handleNavigate = (center: ShelterWithDistance) => {
    setActiveRoute({
      toLat: center.lat,
      toLng: center.lng,
      centerId: center.id,
    });
    onNavigate?.(center.id);

    // Open in native maps app
    const url = `https://www.google.com/maps/dir/?api=1&destination=${center.lat},${center.lng}&travelmode=driving`;
    window.open(url, '_blank');
  };

  if (!userPosition) {
    return (
      <div className="text-center py-8 space-y-4">
        <MapPin className="h-12 w-12 mx-auto text-muted-foreground" />
        <p className="text-muted-foreground">Enable location to find nearest shelters</p>
        <Button onClick={handleLocate} disabled={isLocating} variant="info">
          {isLocating ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Locating...
            </>
          ) : (
            <>
              <MapPin className="h-4 w-4 mr-2" />
              Share My Location
            </>
          )}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filter tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {[
          { value: 'all', label: 'All' },
          { value: 'shelter', label: '🏠 Shelters' },
          { value: 'hospital', label: '🏥 Hospitals' },
          { value: 'relief_camp', label: '⛺ Relief' },
        ].map(f => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
              filter === f.value
                ? 'bg-primary text-primary-foreground'
                : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Shelter list */}
      <div className="space-y-3">
        {sortedCenters.map((center, index) => {
          const typeInfo = getCenterTypeInfo(center.type);
          const occupancyPct = Math.round((center.currentOccupancy / center.capacity) * 100);
          const isFull = occupancyPct >= 95;

          return (
            <div
              key={center.id}
              className={`p-4 rounded-xl border transition-all hover:shadow-md ${
                index === 0 ? 'border-green-300 bg-green-50/50 dark:border-green-800 dark:bg-green-900/10' :
                isFull ? 'border-red-200 bg-red-50/30 dark:border-red-800/50 dark:bg-red-900/10 opacity-60' :
                'border-border bg-card'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    {index === 0 && (
                      <span className="text-xs font-bold text-green-600 bg-green-100 dark:bg-green-900/30 px-2 py-0.5 rounded">
                        NEAREST
                      </span>
                    )}
                    <span className="text-xs" style={{ color: typeInfo.color }}>
                      {typeInfo.emoji} {typeInfo.label}
                    </span>
                  </div>
                  <h3 className="font-semibold text-sm truncate">{center.name}</h3>
                  <p className="text-xs text-muted-foreground truncate">{center.address}</p>
                </div>

                <div className="text-right ml-3 flex-shrink-0">
                  <p className="font-bold text-lg">{formatDistance(center.distance)}</p>
                  <p className="text-xs text-muted-foreground">
                    🚶 {estimateTravelTime(center.distance, 'walk')}
                  </p>
                </div>
              </div>

              {/* Capacity bar */}
              <div className="mt-3 space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground flex items-center gap-1">
                    <Users className="h-3 w-3" />
                    {center.currentOccupancy}/{center.capacity} occupied
                  </span>
                  <span className={`font-medium ${
                    occupancyPct > 90 ? 'text-red-600' :
                    occupancyPct > 70 ? 'text-yellow-600' :
                    'text-green-600'
                  }`}>
                    {isFull ? 'FULL' : `${100 - occupancyPct}% available`}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-secondary rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      occupancyPct > 90 ? 'bg-red-500' :
                      occupancyPct > 70 ? 'bg-yellow-500' :
                      'bg-green-500'
                    }`}
                    style={{ width: `${Math.min(occupancyPct, 100)}%` }}
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => handleNavigate(center)}
                  disabled={isFull}
                  className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                    isFull
                      ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                      : 'bg-blue-600 text-white hover:bg-blue-700'
                  }`}
                >
                  <Navigation className="h-3.5 w-3.5" />
                  Navigate
                </button>
                <a
                  href={`tel:${center.phone}`}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-secondary hover:bg-secondary/80 transition-all"
                >
                  <Phone className="h-3.5 w-3.5" />
                  Call
                </a>
              </div>
            </div>
          );
        })}
      </div>

      {sortedCenters.length === 0 && (
        <div className="text-center py-6 text-muted-foreground">
          <Shield className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm">No centers found for this filter</p>
        </div>
      )}
    </div>
  );
};

export default NearestShelterFinder;
