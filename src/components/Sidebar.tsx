/**
 * City/Region selector sidebar.
 * Selecting a city actually re-centers the map and filters data.
 */

import { useState } from 'react';
import { ChevronDown, ChevronRight, X, MapPin, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAppStore } from '@/store/useAppStore';
import { cityCoordinates, getCentersForCity } from '@/data/rescueCenters';

const Sidebar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [openState, setOpenState] = useState<string | null>(null);
  const { selectedCity, setSelectedCity, rescueCenters } = useAppStore();

  const data: Record<string, string[]> = {
    'Maharashtra': ['Mumbai', 'Pune', 'Nagpur'],
    'Karnataka': ['Bengaluru'],
    'Uttar Pradesh': ['Lucknow'],
    'Delhi NCR': ['Delhi'],
  };

  const handleCitySelect = (city: string) => {
    setSelectedCity(city);
    setIsOpen(false);
  };

  return (
    <>
      {/* Toggle Button */}
      <Button
        variant="outline"
        className="flex items-center gap-2"
        onClick={() => setIsOpen(true)}
      >
        <MapPin className="h-4 w-4" />
        <span className="hidden sm:inline">{selectedCity}</span>
        <ChevronDown className="h-3 w-3" />
      </Button>

      {/* Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar Panel */}
      <div
        className={`fixed top-0 left-0 h-full w-72 bg-card shadow-2xl border-r transition-transform duration-300 z-50 
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <MapPin className="h-5 w-5 text-primary" />
            Select Region
          </h2>
          <button
            onClick={() => setIsOpen(false)}
            className="p-1 rounded-lg hover:bg-secondary transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* States & Cities */}
        <div className="p-4 overflow-y-auto h-[calc(100%-64px)]">
          {Object.entries(data).map(([state, cities]) => (
            <div key={state} className="mb-1">
              {/* State header */}
              <button
                onClick={() => setOpenState(openState === state ? null : state)}
                className="flex items-center justify-between w-full px-3 py-2.5 rounded-lg hover:bg-secondary font-medium text-sm transition-colors"
              >
                <span>{state}</span>
                {openState === state ? (
                  <ChevronDown size={16} className="text-muted-foreground" />
                ) : (
                  <ChevronRight size={16} className="text-muted-foreground" />
                )}
              </button>

              {/* Cities */}
              {openState === state && (
                <ul className="ml-3 mt-1 space-y-0.5">
                  {cities.map((city) => {
                    const isSelected = selectedCity === city;
                    const centerCount = getCentersForCity(city).length;
                    const hasData = cityCoordinates[city] !== undefined;

                    return (
                      <li key={city}>
                        <button
                          onClick={() => handleCitySelect(city)}
                          disabled={!hasData}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-all ${
                            isSelected
                              ? 'bg-primary text-primary-foreground font-medium'
                              : hasData
                                ? 'hover:bg-secondary text-foreground'
                                : 'text-muted-foreground/50 cursor-not-allowed'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            {isSelected && <Check size={14} />}
                            {city}
                          </span>
                          {centerCount > 0 && (
                            <span className={`text-xs px-1.5 py-0.5 rounded ${
                              isSelected ? 'bg-white/20' : 'bg-secondary'
                            }`}>
                              {centerCount} centers
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ))}

          {/* Current selection info */}
          <div className="mt-6 p-3 rounded-lg bg-primary/5 border border-primary/10">
            <p className="text-xs font-medium text-primary">Currently viewing</p>
            <p className="text-sm font-bold">{selectedCity}</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {getCentersForCity(selectedCity).length} rescue centers loaded
            </p>
          </div>
        </div>
      </div>
    </>
  );
};

export default Sidebar;
