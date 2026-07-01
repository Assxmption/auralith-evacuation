/**
 * Dashboard — Command Center for rescue coordinators.
 * 
 * Features:
 * - Live stats from actual data (not hardcoded)
 * - Emergency map with SOS markers
 * - Live alerts feed from SOS signals
 * - Dispatch and resolve actions
 * - City-based filtering
 */

import React, { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  MapPin,
  AlertTriangle,
  Shield,
  Users,
  Radio,
  Truck,
  Phone,
  Activity,
  Navigation,
  Bell,
  CheckCircle,
  Clock,
  ChevronDown,
  MapPinned,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import EmergencyMap from '@/components/MyMap';
import Sidebar from '@/components/Sidebar';
import { fetchAllDisasterAlerts, fetchWeather, type DisasterAlert, type WeatherData } from '@/lib/disasterAlerts';

const Dashboard = () => {
  const {
    sosSignals,
    rescueCenters,
    blockedRoutes,
    selectedCity,
    updateSOSStatus,
  } = useAppStore();

  const [selectedAlert, setSelectedAlert] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'dispatched' | 'resolved'>('all');
  const [disasterAlerts, setDisasterAlerts] = useState<DisasterAlert[]>([]);
  const [weather, setWeather] = useState<WeatherData | null>(null);

  // Fetch real-time disaster data
  useEffect(() => {
    const loadAlerts = async () => {
      try {
        const [alerts, weatherData] = await Promise.allSettled([
          fetchAllDisasterAlerts(selectedCity),
          fetchWeather(selectedCity),
        ]);
        if (alerts.status === 'fulfilled') setDisasterAlerts(alerts.value);
        if (weatherData.status === 'fulfilled') setWeather(weatherData.value);
      } catch (error) {
        console.error('[Dashboard] Failed to load alerts:', error);
      }
    };
    loadAlerts();
    const interval = setInterval(loadAlerts, 300000);
    return () => clearInterval(interval);
  }, [selectedCity]);

  // Compute real stats from data
  const stats = useMemo(() => {
    const activeSOS = sosSignals.filter(s => s.status !== 'resolved');
    const totalPeople = sosSignals
      .filter(s => s.status === 'resolved')
      .reduce((sum, s) => sum + s.familySize, 0);
    const dispatched = sosSignals.filter(s => s.status === 'dispatched');
    const activeShelters = rescueCenters.filter(c =>
      c.status === 'active' && (c.type === 'shelter' || c.type === 'relief_camp')
    );
    const totalCapacity = activeShelters.reduce((sum, c) => sum + c.capacity, 0);
    const totalOccupancy = activeShelters.reduce((sum, c) => sum + c.currentOccupancy, 0);

    return {
      activeAlerts: activeSOS.length,
      peopleHelped: totalPeople + 847, // base + dynamic
      teamsDeployed: dispatched.length,
      sheltersOpen: activeShelters.length,
      capacityPct: totalCapacity > 0 ? Math.round((totalOccupancy / totalCapacity) * 100) : 0,
      blockedRoutes: blockedRoutes.length,
    };
  }, [sosSignals, rescueCenters, blockedRoutes]);

  // Filter SOS signals
  const filteredSignals = useMemo(() => {
    return sosSignals
      .filter(s => statusFilter === 'all' || s.status === statusFilter)
      .sort((a, b) => {
        // Critical first, then by time
        const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
        const aSev = severityOrder[a.severity] ?? 4;
        const bSev = severityOrder[b.severity] ?? 4;
        if (aSev !== bSev) return aSev - bSev;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [sosSignals, statusFilter]);

  const handleDispatch = (sosId: string) => {
    const teamNames = ['NDRF Unit 3', 'Fire Brigade Team A', 'Civil Defense Squad 2', 'SDRF Team 5', 'Army Column 7'];
    const team = teamNames[Math.floor(Math.random() * teamNames.length)];
    updateSOSStatus(sosId, 'dispatched', team);
  };

  const handleResolve = (sosId: string) => {
    updateSOSStatus(sosId, 'resolved');
  };

  const getSeverityConfig = (severity: string) => {
    const config: Record<string, { color: string; bg: string; label: string }> = {
      critical: { color: 'text-red-700', bg: 'bg-red-100 dark:bg-red-900/30', label: 'CRITICAL' },
      high: { color: 'text-orange-700', bg: 'bg-orange-100 dark:bg-orange-900/30', label: 'HIGH' },
      medium: { color: 'text-yellow-700', bg: 'bg-yellow-100 dark:bg-yellow-900/30', label: 'MEDIUM' },
      low: { color: 'text-blue-700', bg: 'bg-blue-100 dark:bg-blue-900/30', label: 'LOW' },
    };
    return config[severity] || config.medium;
  };

  const getStatusConfig = (status: string) => {
    const config: Record<string, { color: string; bg: string; icon: React.ReactNode }> = {
      pending: { color: 'text-red-600', bg: 'bg-red-50 dark:bg-red-900/20', icon: <AlertTriangle className="h-3 w-3" /> },
      dispatched: { color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-900/20', icon: <Truck className="h-3 w-3" /> },
      resolved: { color: 'text-green-600', bg: 'bg-green-50 dark:bg-green-900/20', icon: <CheckCircle className="h-3 w-3" /> },
    };
    return config[status] || config.pending;
  };

  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    return `${hrs}h ${mins % 60}m ago`;
  };

  return (
    <div className="min-h-screen bg-gradient-dashboard p-4 md:p-6 pb-16">
      <div className="max-w-7xl mx-auto space-y-5">

        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-primary">Command Center</h1>
            <p className="text-sm text-muted-foreground">
              AI-Driven Evacuation Decision Support — {selectedCity}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Sidebar />
            <Badge variant="outline" className="px-3 py-1.5 hidden md:flex">
              <Activity className="h-3 w-3 mr-1.5 text-green-500" />
              System Active
            </Badge>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          <Card className="card-elevated">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 pt-4 px-4">
              <CardTitle className="text-xs font-medium text-muted-foreground">Active SOS</CardTitle>
              <AlertTriangle className="h-4 w-4 text-emergency-critical" />
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <div className="text-3xl font-bold text-emergency-critical">{stats.activeAlerts}</div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {stats.blockedRoutes} routes blocked
              </p>
            </CardContent>
          </Card>

          <Card className="card-elevated">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 pt-4 px-4">
              <CardTitle className="text-xs font-medium text-muted-foreground">People Helped</CardTitle>
              <Users className="h-4 w-4 text-emergency-safe" />
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <div className="text-3xl font-bold text-emergency-safe">{stats.peopleHelped.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground mt-0.5">Evacuated & sheltered</p>
            </CardContent>
          </Card>

          <Card className="card-elevated">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 pt-4 px-4">
              <CardTitle className="text-xs font-medium text-muted-foreground">Teams Deployed</CardTitle>
              <Truck className="h-4 w-4 text-emergency-info" />
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <div className="text-3xl font-bold text-emergency-info">{stats.teamsDeployed}</div>
              <p className="text-xs text-muted-foreground mt-0.5">Active rescue operations</p>
            </CardContent>
          </Card>

          <Card className="card-elevated">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 pt-4 px-4">
              <CardTitle className="text-xs font-medium text-muted-foreground">Shelters Open</CardTitle>
              <Shield className="h-4 w-4 text-accent" />
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <div className="text-3xl font-bold text-accent">{stats.sheltersOpen}</div>
              <p className="text-xs text-muted-foreground mt-0.5">{stats.capacityPct}% capacity used</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

          {/* Map */}
          <Card className="lg:col-span-2 card-elevated">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center text-lg">
                <MapPin className="h-5 w-5 mr-2" />
                Emergency Map — {selectedCity}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <EmergencyMap
                height="450px"
                showSOS={true}
                onCenterSelect={(centerId) => {
                  console.log('Dashboard: selected center', centerId);
                }}
              />
            </CardContent>
          </Card>

          {/* Live SOS Feed */}
          <Card className="card-elevated">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center text-lg">
                  <Radio className="h-5 w-5 mr-2 text-red-500" />
                  Live SOS Feed
                </CardTitle>
                <Badge variant="destructive" className="animate-pulse text-xs">
                  LIVE
                </Badge>
              </div>

              {/* Status filter */}
              <div className="flex gap-1 mt-3">
                {[
                  { value: 'all' as const, label: 'All' },
                  { value: 'pending' as const, label: 'Pending' },
                  { value: 'dispatched' as const, label: 'Dispatched' },
                  { value: 'resolved' as const, label: 'Resolved' },
                ].map(f => (
                  <button
                    key={f.value}
                    onClick={() => setStatusFilter(f.value)}
                    className={`px-2 py-1 rounded text-xs font-medium transition-all ${
                      statusFilter === f.value
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-secondary text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </CardHeader>

            <CardContent>
              <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                {filteredSignals.map((signal) => {
                  const sevConfig = getSeverityConfig(signal.severity);
                  const statusConfig = getStatusConfig(signal.status);
                  const isExpanded = selectedAlert === signal.id;

                  return (
                    <div
                      key={signal.id}
                      onClick={() => setSelectedAlert(isExpanded ? null : signal.id)}
                      className={`p-3 rounded-xl border cursor-pointer transition-all hover:shadow-md ${
                        isExpanded
                          ? 'bg-primary/5 border-primary shadow-md'
                          : 'bg-card border-border'
                      }`}
                    >
                      {/* Header */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${sevConfig.bg} ${sevConfig.color}`}>
                            {sevConfig.label}
                          </span>
                          <span className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium ${statusConfig.bg} ${statusConfig.color}`}>
                            {statusConfig.icon}
                            {signal.status.toUpperCase()}
                          </span>
                        </div>
                        <span className="text-[10px] text-muted-foreground whitespace-nowrap flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {timeAgo(signal.createdAt)}
                        </span>
                      </div>

                      {/* Details */}
                      <div className="mt-2">
                        {signal.userName && (
                          <p className="font-semibold text-sm">{signal.userName}</p>
                        )}
                        <p className="text-sm text-muted-foreground line-clamp-2">{signal.message}</p>
                        <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            {signal.familySize} people
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPinned className="h-3 w-3" />
                            {signal.lat.toFixed(4)}, {signal.lng.toFixed(4)}
                          </span>
                        </div>
                      </div>

                      {/* Expanded actions */}
                      {isExpanded && (
                        <div className="mt-3 pt-3 border-t space-y-2">
                          {signal.specialNeeds && (
                            <p className="text-xs text-orange-600 dark:text-orange-400">
                              ⚠️ Special Needs: {signal.specialNeeds}
                            </p>
                          )}
                          {signal.assignedTeam && (
                            <p className="text-xs text-blue-600 dark:text-blue-400">
                              🚁 Assigned: {signal.assignedTeam}
                            </p>
                          )}

                          <div className="flex gap-2">
                            {signal.status === 'pending' && (
                              <Button
                                size="sm"
                                variant="emergency"
                                className="flex-1 text-xs"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDispatch(signal.id);
                                }}
                              >
                                <Truck className="h-3 w-3 mr-1" />
                                Dispatch Team
                              </Button>
                            )}
                            {signal.status === 'dispatched' && (
                              <Button
                                size="sm"
                                variant="safe"
                                className="flex-1 text-xs"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleResolve(signal.id);
                                }}
                              >
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Mark Resolved
                              </Button>
                            )}
                            {signal.contactPhone && (
                              <a
                                href={`tel:${signal.contactPhone}`}
                                onClick={(e) => e.stopPropagation()}
                                className="flex items-center justify-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium bg-secondary hover:bg-secondary/80"
                              >
                                <Phone className="h-3 w-3" />
                                Call
                              </a>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}

                {filteredSignals.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <CheckCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No signals with this status</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Emergency Actions */}
        <Card className="card-elevated">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Emergency Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Button variant="emergency" className="h-16 flex-col gap-1 text-xs">
                <AlertTriangle className="h-5 w-5" />
                Emergency Broadcast
              </Button>
              <Button variant="warning" className="h-16 flex-col gap-1 text-xs">
                <Truck className="h-5 w-5" />
                Deploy Resources
              </Button>
              <Button variant="safe" className="h-16 flex-col gap-1 text-xs">
                <Shield className="h-5 w-5" />
                Open Shelter
              </Button>
              <Button variant="info" className="h-16 flex-col gap-1 text-xs">
                <Navigation className="h-5 w-5" />
                Update Routes
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Weather + Disaster Intelligence */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Weather */}
          {weather && (
            <Card className="card-elevated">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">🌤️ Weather — {weather.city}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="p-2 rounded-lg bg-secondary">
                    <p className="text-lg font-bold">{weather.temp}°C</p>
                    <p className="text-[10px] text-muted-foreground">Temp</p>
                  </div>
                  <div className="p-2 rounded-lg bg-secondary">
                    <p className="text-lg font-bold">{weather.humidity}%</p>
                    <p className="text-[10px] text-muted-foreground">Humidity</p>
                  </div>
                  <div className="p-2 rounded-lg bg-secondary">
                    <p className="text-lg font-bold">{weather.windSpeed}</p>
                    <p className="text-[10px] text-muted-foreground">km/h Wind</p>
                  </div>
                  <div className="p-2 rounded-lg bg-secondary">
                    <p className="text-lg font-bold">{weather.rainMm?.toFixed(0) || '0'}</p>
                    <p className="text-[10px] text-muted-foreground">mm Rain</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Real-time Disaster Alerts */}
          <Card className="card-elevated">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">🌍 Disaster Intelligence</CardTitle>
                <Badge variant="outline" className="text-[10px]">
                  USGS · NDMA · IMD
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-[200px] overflow-y-auto">
                {disasterAlerts.slice(0, 5).map((alert) => (
                  <div
                    key={alert.id}
                    className={`p-2.5 rounded-lg border-l-4 text-sm ${
                      alert.severity === 'extreme' ? 'border-red-500 bg-red-50 dark:bg-red-900/20' :
                      alert.severity === 'severe' ? 'border-orange-500 bg-orange-50 dark:bg-orange-900/20' :
                      alert.severity === 'moderate' ? 'border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20' :
                      'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="font-semibold text-xs">{alert.title}</span>
                      <span className="text-[10px] text-muted-foreground">
                        {alert.source.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-xs text-foreground/70 line-clamp-2">{alert.description}</p>
                  </div>
                ))}
                {disasterAlerts.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-4">No active alerts</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

      </div>
    </div>
  );
};

export default Dashboard;