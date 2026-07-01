/**
 * SOS Button — Emergency distress signal component.
 * 
 * Features:
 * - Long-press (3s) to activate (prevents accidental triggers)
 * - Captures GPS coordinates via geolocation API
 * - Stores in IndexedDB for offline sync
 * - Haptic feedback via Vibration API
 * - Severity selection
 */

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { AlertTriangle, Loader2, MapPin, CheckCircle } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { getCurrentPosition } from '@/lib/geolocation';
import { savePendingSOS } from '@/lib/offlineStorage';
import { sanitizeInput, sanitizePhoneNumber, generateSecureId, truncateCoordinates, checkRateLimit, validateCoordinates } from '@/lib/security';
import type { SOSSignal } from '@/data/rescueCenters';

type SOSSeverity = 'critical' | 'high' | 'medium' | 'low';

interface SOSButtonProps {
  onActivated?: (signal: SOSSignal) => void;
}

const SOSButton: React.FC<SOSButtonProps> = ({ onActivated }) => {
  const { addSOSSignal, setUserPosition } = useAppStore();

  const [state, setState] = useState<'idle' | 'holding' | 'capturing' | 'sent' | 'error' | 'rate_limited'>('idle');
  const [rateLimitMessage, setRateLimitMessage] = useState('');
  const [holdProgress, setHoldProgress] = useState(0);
  const [severity, setSeverity] = useState<SOSSeverity>('critical');
  const [familySize, setFamilySize] = useState(1);
  const [message, setMessage] = useState('');
  const [specialNeeds, setSpecialNeeds] = useState('');
  const [capturedLocation, setCapturedLocation] = useState<{ lat: number; lng: number } | null>(null);

  const holdTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const holdStartRef = useRef<number>(0);
  const HOLD_DURATION = 3000; // 3 seconds

  const startHold = useCallback(() => {
    if (state !== 'idle') return;
    setState('holding');
    holdStartRef.current = Date.now();

    // Haptic feedback start
    if ('vibrate' in navigator) {
      navigator.vibrate(50);
    }

    holdTimerRef.current = setInterval(() => {
      const elapsed = Date.now() - holdStartRef.current;
      const progress = Math.min(elapsed / HOLD_DURATION, 1);
      setHoldProgress(progress);

      if (progress >= 1) {
        clearInterval(holdTimerRef.current!);
        activateSOS();
      }
    }, 50);
  }, [state]);

  const cancelHold = useCallback(() => {
    if (holdTimerRef.current) {
      clearInterval(holdTimerRef.current);
    }
    setState('idle');
    setHoldProgress(0);
  }, []);

  const activateSOS = async () => {
    // ── RATE LIMITING ──────────────────────────────────────────────
    const rateCheck = checkRateLimit('sos_submit', 3, 300000); // 3 per 5 min
    if (!rateCheck.allowed) {
      setState('rate_limited');
      const resetMinutes = Math.ceil(rateCheck.resetIn / 60000);
      setRateLimitMessage(`Rate limited — try again in ${resetMinutes} min`);
      if ('vibrate' in navigator) navigator.vibrate(100);
      setTimeout(() => { setState('idle'); setRateLimitMessage(''); }, 5000);
      return;
    }

    setState('capturing');
    setHoldProgress(1);

    // Strong haptic feedback
    if ('vibrate' in navigator) {
      navigator.vibrate([200, 100, 200]);
    }

    try {
      // Capture GPS
      const position = await getCurrentPosition();
      setUserPosition(position);

      // ── GPS PRIVACY ─────────────────────────────────────────────
      // Truncate to 4 decimal places (~11m accuracy) for storage
      const truncated = truncateCoordinates(position.lat, position.lng, 4);
      
      // Validate coordinates are physically possible
      if (!validateCoordinates(truncated.lat, truncated.lng)) {
        throw new Error('Invalid GPS coordinates detected');
      }

      setCapturedLocation({ lat: truncated.lat, lng: truncated.lng });

      // ── INPUT SANITIZATION ──────────────────────────────────────
      const sanitizedMessage = sanitizeInput(message || `Emergency SOS — ${severity} priority`);
      const sanitizedNeeds = sanitizeInput(specialNeeds);

      // Create SOS signal with cryptographic ID
      const signal: SOSSignal = {
        id: generateSecureId('sos'),
        lat: truncated.lat,
        lng: truncated.lng,
        severity,
        familySize: Math.max(1, Math.min(99, Math.floor(familySize))), // Validate range
        specialNeeds: sanitizedNeeds,
        message: sanitizedMessage,
        status: 'pending',
        createdAt: new Date().toISOString(),
        contactPhone: '',
        userName: '',
      };

      // Save to IndexedDB (encrypted at rest via AES-256-GCM)
      await savePendingSOS(signal);

      // Add to global store
      addSOSSignal(signal);

      setState('sent');
      onActivated?.(signal);

      // Reset after 10 seconds
      setTimeout(() => {
        setState('idle');
        setHoldProgress(0);
        setCapturedLocation(null);
        setMessage('');
      }, 10000);

    } catch (error) {
      console.error('[SOS] Activation failed:', error);
      setState('error');
      setTimeout(() => setState('idle'), 5000);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (holdTimerRef.current) clearInterval(holdTimerRef.current);
    };
  }, []);

  return (
    <div className="space-y-4">
      {/* Severity selector */}
      {state === 'idle' && (
        <div className="space-y-3">
          <label className="text-sm font-medium text-muted-foreground">Emergency Severity</label>
          <div className="grid grid-cols-4 gap-2">
            {([
              { value: 'critical', label: 'Critical', color: 'bg-red-600' },
              { value: 'high', label: 'High', color: 'bg-orange-500' },
              { value: 'medium', label: 'Medium', color: 'bg-yellow-500' },
              { value: 'low', label: 'Low', color: 'bg-blue-500' },
            ] as { value: SOSSeverity; label: string; color: string }[]).map(opt => (
              <button
                key={opt.value}
                onClick={() => setSeverity(opt.value)}
                className={`px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                  severity === opt.value
                    ? `${opt.color} text-white scale-105 shadow-lg`
                    : 'bg-secondary text-foreground hover:bg-secondary/80'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">People with you</label>
              <div className="flex items-center gap-2 mt-1">
                <button
                  onClick={() => setFamilySize(Math.max(1, familySize - 1))}
                  className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center text-lg font-bold hover:bg-secondary/80"
                >-</button>
                <span className="w-8 text-center text-lg font-bold">{familySize}</span>
                <button
                  onClick={() => setFamilySize(Math.min(20, familySize + 1))}
                  className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center text-lg font-bold hover:bg-secondary/80"
                >+</button>
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Special needs</label>
              <input
                type="text"
                placeholder="e.g., wheelchair, infant"
                value={specialNeeds}
                onChange={(e) => setSpecialNeeds(e.target.value)}
                className="mt-1 w-full text-sm border rounded-lg px-3 py-1.5 bg-background"
              />
            </div>
          </div>

          <textarea
            placeholder="Describe your situation (optional)..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full text-sm border rounded-lg px-3 py-2 bg-background min-h-[60px] resize-none"
          />
        </div>
      )}

      {/* SOS Button */}
      <button
        onMouseDown={startHold}
        onMouseUp={cancelHold}
        onMouseLeave={cancelHold}
        onTouchStart={startHold}
        onTouchEnd={cancelHold}
        disabled={state === 'capturing' || state === 'sent' || state === 'rate_limited'}
        className={`relative w-full h-24 rounded-2xl text-white font-bold text-lg transition-all overflow-hidden select-none ${
          state === 'idle' ? 'bg-red-600 hover:bg-red-700 active:scale-[0.98] cursor-pointer' :
          state === 'holding' ? 'bg-red-700 scale-[0.98]' :
          state === 'capturing' ? 'bg-red-800' :
          state === 'sent' ? 'bg-green-600' :
          state === 'rate_limited' ? 'bg-amber-600' :
          state === 'error' ? 'bg-gray-600' : 'bg-red-600'
        }`}
      >
        {/* Hold progress bar */}
        {state === 'holding' && (
          <div
            className="absolute bottom-0 left-0 h-1.5 bg-white/50 transition-all"
            style={{ width: `${holdProgress * 100}%` }}
          />
        )}

        {/* Content */}
        <div className="flex items-center justify-center gap-3">
          {state === 'idle' && (
            <>
              <AlertTriangle className="h-8 w-8" />
              <div className="text-left">
                <div className="text-lg">SEND SOS</div>
                <div className="text-xs font-normal opacity-75">Hold for 3 seconds to activate</div>
              </div>
            </>
          )}
          {state === 'holding' && (
            <>
              <AlertTriangle className="h-8 w-8 animate-pulse" />
              <div>
                <div className="text-lg">HOLD... {Math.round(holdProgress * 3)}s</div>
                <div className="text-xs font-normal opacity-75">Release to cancel</div>
              </div>
            </>
          )}
          {state === 'capturing' && (
            <>
              <Loader2 className="h-8 w-8 animate-spin" />
              <span>Capturing GPS & sending...</span>
            </>
          )}
          {state === 'sent' && (
            <>
              <CheckCircle className="h-8 w-8" />
              <div className="text-left">
                <div>SOS SENT ✓</div>
                <div className="text-xs font-normal opacity-75">
                  Help is on the way
                </div>
              </div>
            </>
          )}
          {state === 'rate_limited' && (
            <>
              <AlertTriangle className="h-8 w-8" />
              <span>{rateLimitMessage}</span>
            </>
          )}
          {state === 'error' && (
            <>
              <AlertTriangle className="h-8 w-8" />
              <span>Failed — Tap to retry</span>
            </>
          )}
        </div>
      </button>

      {/* Location confirmation */}
      {capturedLocation && state === 'sent' && (
        <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800 text-sm space-y-1">
          <div className="flex items-center gap-2 text-green-700 dark:text-green-400 font-medium">
            <MapPin className="h-4 w-4" />
            Location Captured
          </div>
          <p className="text-green-600 dark:text-green-500 text-xs font-mono">
            {capturedLocation.lat.toFixed(6)}°N, {capturedLocation.lng.toFixed(6)}°E
          </p>
          <p className="text-green-600 dark:text-green-500 text-xs">
            Severity: {severity.toUpperCase()} · People: {familySize}
          </p>
        </div>
      )}
    </div>
  );
};

export default SOSButton;
