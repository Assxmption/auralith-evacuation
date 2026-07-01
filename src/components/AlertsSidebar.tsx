/**
 * AlertsSidebar — Right-side panel showing live alerts from SOS signals.
 * Uses real data from the Zustand store.
 */

import { useState } from 'react';
import { X, Bell, AlertTriangle, Truck, CheckCircle, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAppStore } from '@/store/useAppStore';

const AlertsSidebar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { sosSignals, blockedRoutes } = useAppStore();

  const pendingCount = sosSignals.filter(s => s.status === 'pending').length;

  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    return `${Math.floor(mins / 60)}h ago`;
  };

  return (
    <>
      {/* Toggle Button */}
      <Button
        variant="outline"
        size="sm"
        className="relative flex items-center gap-1.5 h-8"
        onClick={() => setIsOpen(true)}
      >
        <Bell className="h-3.5 w-3.5" />
        <span className="hidden sm:inline text-xs">Alerts</span>
        {pendingCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center font-bold animate-pulse">
            {pendingCount}
          </span>
        )}
      </Button>

      {/* Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Right Sidebar */}
      <div
        className={`fixed top-0 right-0 h-full w-80 bg-card shadow-2xl border-l transition-transform duration-300 z-50
          ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Bell className="h-4 w-4 text-primary" />
            Live Alerts
            {pendingCount > 0 && (
              <span className="px-1.5 py-0.5 bg-red-100 text-red-600 text-xs rounded-full font-bold">
                {pendingCount}
              </span>
            )}
          </h2>
          <button
            onClick={() => setIsOpen(false)}
            className="p-1 rounded-lg hover:bg-secondary transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Alerts List */}
        <div className="p-3 space-y-2 overflow-y-auto h-[calc(100%-120px)]">
          {/* SOS Signals */}
          {sosSignals.map((signal) => (
            <div
              key={signal.id}
              className={`p-3 rounded-lg border text-sm ${
                signal.severity === 'critical'
                  ? 'border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-900/20'
                  : signal.severity === 'high'
                    ? 'border-orange-300 bg-orange-50 dark:border-orange-800 dark:bg-orange-900/20'
                    : signal.severity === 'medium'
                      ? 'border-yellow-300 bg-yellow-50 dark:border-yellow-800 dark:bg-yellow-900/20'
                      : 'border-blue-300 bg-blue-50 dark:border-blue-800 dark:bg-blue-900/20'
              }`}
            >
              <div className="flex justify-between text-xs mb-1">
                <div className="flex items-center gap-1.5">
                  {signal.status === 'pending' && <AlertTriangle className="h-3 w-3 text-red-500" />}
                  {signal.status === 'dispatched' && <Truck className="h-3 w-3 text-blue-500" />}
                  {signal.status === 'resolved' && <CheckCircle className="h-3 w-3 text-green-500" />}
                  <span className="font-semibold">
                    {signal.userName || 'Unknown'}
                  </span>
                </div>
                <span className="text-muted-foreground flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {timeAgo(signal.createdAt)}
                </span>
              </div>
              <p className="text-foreground/80 line-clamp-2">{signal.message}</p>
              <div className="flex items-center gap-2 mt-1">
                <span className={`text-[10px] font-bold px-1 py-0.5 rounded ${
                  signal.severity === 'critical' ? 'bg-red-200 text-red-700' :
                  signal.severity === 'high' ? 'bg-orange-200 text-orange-700' :
                  'bg-yellow-200 text-yellow-700'
                }`}>
                  {signal.severity.toUpperCase()}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  👥 {signal.familySize}
                </span>
              </div>
            </div>
          ))}

          {/* Blocked Routes */}
          {blockedRoutes.map((route) => (
            <div
              key={route.id}
              className="p-3 rounded-lg border border-gray-300 bg-gray-50 dark:border-gray-700 dark:bg-gray-900/20 text-sm"
            >
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-orange-600">🚧 Route Blocked</span>
                <span className="text-muted-foreground">{timeAgo(route.reportedAt)}</span>
              </div>
              <p className="text-foreground/80">{route.reason}</p>
              <span className={`text-[10px] font-bold px-1 py-0.5 rounded mt-1 inline-block ${
                route.severity === 'flooded' ? 'bg-red-200 text-red-700' :
                route.severity === 'blocked' ? 'bg-orange-200 text-orange-700' :
                'bg-yellow-200 text-yellow-700'
              }`}>
                {route.severity.toUpperCase()}
              </span>
            </div>
          ))}
        </div>

        {/* Summary footer */}
        <div className="absolute bottom-0 left-0 right-0 p-3 border-t bg-card">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{sosSignals.length} total signals</span>
            <span>{blockedRoutes.length} routes affected</span>
          </div>
        </div>
      </div>
    </>
  );
};

export default AlertsSidebar;
