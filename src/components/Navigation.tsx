/**
 * Top navigation bar for Auralith.
 * Handles view switching between Command Center and Citizen Portal.
 */

import React from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Shield,
  Users,
  Settings,
  Activity,
  Bell,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import AlertsSidebar from './AlertsSidebar';
import Logo from '@/assets/logo.png';

const Navigation: React.FC = () => {
  const { currentView, setCurrentView, isOnline, sosSignals } = useAppStore();

  const pendingCount = sosSignals.filter(s => s.status === 'pending').length;

  return (
    <nav className="bg-card border-b border-border px-4 md:px-6 py-3 sticky top-0 z-30">
      <div className="max-w-7xl mx-auto flex items-center justify-between">

        {/* Logo */}
        <div className="flex items-center space-x-3">
          <img
            src={Logo}
            alt="Auralith Logo"
            className="h-12 w-12 md:h-14 md:w-14 rounded-lg object-contain"
          />
          <div className="hidden sm:block">
            <h1 className="font-bold text-base md:text-lg text-primary leading-tight">AURALITH</h1>
            <p className="text-[10px] text-muted-foreground leading-tight">Emergency Management System</p>
          </div>
        </div>

        {/* View Toggle + Actions */}
        <div className="flex items-center space-x-3">
          {/* Online/Offline indicator */}
          <div className={`hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
            isOnline
              ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
              : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
          }`}>
            <div className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-green-500' : 'bg-amber-500'}`} />
            {isOnline ? 'Online' : 'Offline'}
          </div>

          {/* View toggle */}
          <div className="flex bg-secondary rounded-lg p-0.5">
            <Button
              variant={currentView === 'dashboard' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setCurrentView('dashboard')}
              className="flex items-center space-x-1.5 text-xs h-8"
            >
              <Settings className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Command Center</span>
            </Button>
            <Button
              variant={currentView === 'citizen' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setCurrentView('citizen')}
              className="flex items-center space-x-1.5 text-xs h-8"
            >
              <Users className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Citizen Portal</span>
            </Button>
          </div>

          {/* Alerts */}
          <AlertsSidebar />

          {/* Pending SOS badge */}
          {pendingCount > 0 && currentView === 'dashboard' && (
            <Badge variant="destructive" className="text-[10px] px-1.5 py-0.5 animate-pulse">
              {pendingCount} SOS
            </Badge>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navigation;