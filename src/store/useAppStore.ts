/**
 * Global state management for Auralith using Zustand.
 * Lightweight, TypeScript-first store — no boilerplate.
 */

import { create } from 'zustand';
import type { GeoPosition } from '@/lib/geolocation';
import type { SOSSignal, RescueCenter } from '@/data/rescueCenters';
import { allRescueCenters, mockSOSSignals, blockedRoutes, type BlockedRoute } from '@/data/rescueCenters';
import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';

interface AppState {
  // User
  userPosition: GeoPosition | null;
  setUserPosition: (pos: GeoPosition) => void;

  // City selection
  selectedCity: string;
  setSelectedCity: (city: string) => void;

  // Online status
  isOnline: boolean;
  setIsOnline: (status: boolean) => void;

  // Rescue Centers
  rescueCenters: RescueCenter[];
  updateCenterOccupancy: (id: string, occupancy: number) => void;

  // SOS Signals
  sosSignals: SOSSignal[];
  addSOSSignal: (signal: SOSSignal) => void;
  updateSOSStatus: (id: string, status: SOSSignal['status'], team?: string) => void;

  // Blocked Routes
  blockedRoutes: BlockedRoute[];
  addBlockedRoute: (route: BlockedRoute) => void;

  // Active route for citizen
  activeRoute: { toLat: number; toLng: number; centerId: string } | null;
  setActiveRoute: (route: { toLat: number; toLng: number; centerId: string } | null) => void;
  
  // View state
  currentView: 'dashboard' | 'citizen';
  setCurrentView: (view: 'dashboard' | 'citizen') => void;
}

export const useAppStore = create<AppState>((set) => ({
  // User
  userPosition: null,
  setUserPosition: (pos) => set({ userPosition: pos }),

  // City
  selectedCity: 'Pune',
  setSelectedCity: (city) => set({ selectedCity: city }),

  // Online
  isOnline: navigator.onLine,
  setIsOnline: (status) => set({ isOnline: status }),

  // Rescue Centers
  rescueCenters: allRescueCenters,
  updateCenterOccupancy: (id, occupancy) =>
    set((state) => ({
      rescueCenters: state.rescueCenters.map((c) =>
        c.id === id ? { ...c, currentOccupancy: occupancy } : c
      ),
    })),

  // SOS
  sosSignals: mockSOSSignals,
  addSOSSignal: (signal) =>
    set((state) => ({
      sosSignals: [signal, ...state.sosSignals],
    })),
  updateSOSStatus: (id, status, team) =>
    set((state) => ({
      sosSignals: state.sosSignals.map((s) =>
        s.id === id
          ? {
              ...s,
              status,
              assignedTeam: team || s.assignedTeam,
              resolvedAt: status === 'resolved' ? new Date().toISOString() : s.resolvedAt,
            }
          : s
      ),
    })),

  // Blocked Routes
  blockedRoutes: blockedRoutes,
  addBlockedRoute: (route) =>
    set((state) => ({
      blockedRoutes: [...state.blockedRoutes, route],
    })),

  // Active route
  activeRoute: null,
  setActiveRoute: (route) => set({ activeRoute: route }),

  // View
  currentView: 'dashboard',
  setCurrentView: (view) => set({ currentView: view }),
}));

// Initialize Supabase Realtime Subscription if configured
if (isSupabaseConfigured && supabase) {
  supabase
    .channel('sos_signals_channel')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'sos_signals' },
      (payload) => {
        console.log('[Realtime] New SOS Signal:', payload.new);
        useAppStore.getState().addSOSSignal(payload.new as SOSSignal);
      }
    )
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'sos_signals' },
      (payload) => {
        console.log('[Realtime] SOS Signal Updated:', payload.new);
        const { id, status, assignedTeam } = payload.new;
        useAppStore.getState().updateSOSStatus(id, status, assignedTeam);
      }
    )
    .subscribe();
}
