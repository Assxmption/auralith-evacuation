/**
 * Offline/Online status indicator banner.
 * Shows when the user is offline and displays pending SOS count.
 */

import React, { useEffect, useState } from 'react';
import { Wifi, WifiOff, CloudOff, RefreshCw } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { getPendingSOSCount } from '@/lib/offlineStorage';

const OfflineIndicator: React.FC = () => {
  const { isOnline, setIsOnline } = useAppStore();
  const [pendingCount, setPendingCount] = useState(0);
  const [lastSynced, setLastSynced] = useState<Date | null>(null);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setLastSynced(new Date());
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Check pending SOS count periodically
    const checkPending = async () => {
      try {
        const count = await getPendingSOSCount();
        setPendingCount(count);
      } catch {
        // IndexedDB might not be available
      }
    };

    checkPending();
    const interval = setInterval(checkPending, 10000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(interval);
    };
  }, [setIsOnline]);

  // Don't show anything when online and no pending signals
  if (isOnline && pendingCount === 0) {
    return null;
  }

  return (
    <div
      className={`fixed bottom-0 left-0 right-0 z-50 px-4 py-2 text-sm font-medium flex items-center justify-between transition-all duration-300 ${
        isOnline
          ? 'bg-emerald-600 text-white'
          : 'bg-amber-600 text-white'
      }`}
    >
      <div className="flex items-center gap-2">
        {isOnline ? (
          <>
            <Wifi className="h-4 w-4" />
            <span>Back online</span>
          </>
        ) : (
          <>
            <WifiOff className="h-4 w-4" />
            <span>Offline — Using cached data</span>
          </>
        )}
      </div>

      <div className="flex items-center gap-4">
        {pendingCount > 0 && (
          <div className="flex items-center gap-1">
            <CloudOff className="h-4 w-4" />
            <span>{pendingCount} SOS pending sync</span>
          </div>
        )}

        {lastSynced && (
          <span className="text-xs opacity-75">
            Last synced: {lastSynced.toLocaleTimeString()}
          </span>
        )}

        {isOnline && pendingCount > 0 && (
          <button className="flex items-center gap-1 bg-white/20 rounded px-2 py-1 text-xs hover:bg-white/30 transition-colors">
            <RefreshCw className="h-3 w-3" />
            Sync now
          </button>
        )}
      </div>
    </div>
  );
};

export default OfflineIndicator;
