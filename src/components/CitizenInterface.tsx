/**
 * CitizenInterface — The public-facing emergency portal for stranded citizens.
 * 
 * Features:
 * - SOS button with real GPS capture (encrypted, rate-limited)
 * - Nearest shelter finder with distance/capacity
 * - Evacuation route map
 * - Real government emergency helplines (verified numbers)
 * - Live disaster alerts from USGS, IMD, NDMA
 * - Real-time weather data
 */

import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  MapPin,
  AlertTriangle,
  Shield,
  Navigation,
  Phone,
  Heart,
  Users,
  Flame,
  Radio,
  Cloud,
  Droplets,
  Wind,
  Eye,
  Thermometer,
  Loader2,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { getCurrentPosition } from '@/lib/geolocation';
import SOSButton from '@/components/SOSButton';
import NearestShelterFinder from '@/components/NearestShelterFinder';
import EmergencyMap from '@/components/MyMap';
import {
  fetchAllDisasterAlerts,
  fetchWeather,
  EMERGENCY_HELPLINES,
  type DisasterAlert,
  type WeatherData,
} from '@/lib/disasterAlerts';

const CitizenInterface = () => {
  const { userPosition, setUserPosition, selectedCity } = useAppStore();
  const [activeTab, setActiveTab] = useState<'sos' | 'shelters' | 'map' | 'alerts'>('sos');
  const [alerts, setAlerts] = useState<DisasterAlert[]>([]);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);

  // Auto-detect location on mount
  useEffect(() => {
    if (!userPosition) {
      getCurrentPosition().then(pos => {
        setUserPosition(pos);
      }).catch(console.error);
    }
  }, []);

  // Fetch real-time alerts and weather
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [alertData, weatherData] = await Promise.allSettled([
          fetchAllDisasterAlerts(selectedCity),
          fetchWeather(selectedCity),
        ]);

        if (alertData.status === 'fulfilled') setAlerts(alertData.value);
        if (weatherData.status === 'fulfilled') setWeather(weatherData.value);
      } catch (error) {
        console.error('[CitizenInterface] Failed to load data:', error);
      }
      setLoading(false);
    };

    loadData();

    // Refresh every 5 minutes
    const interval = setInterval(loadData, 300000);
    return () => clearInterval(interval);
  }, [selectedCity]);

  const getSeverityConfig = (severity: string) => {
    const config: Record<string, { border: string; bg: string; text: string; badge: string }> = {
      extreme: { border: 'border-red-500', bg: 'bg-red-50 dark:bg-red-900/20', text: 'text-red-700 dark:text-red-400', badge: 'bg-red-600 text-white' },
      severe: { border: 'border-orange-500', bg: 'bg-orange-50 dark:bg-orange-900/20', text: 'text-orange-700 dark:text-orange-400', badge: 'bg-orange-500 text-white' },
      moderate: { border: 'border-yellow-500', bg: 'bg-yellow-50 dark:bg-yellow-900/20', text: 'text-yellow-700 dark:text-yellow-400', badge: 'bg-yellow-500 text-white' },
      minor: { border: 'border-blue-500', bg: 'bg-blue-50 dark:bg-blue-900/20', text: 'text-blue-700 dark:text-blue-400', badge: 'bg-blue-500 text-white' },
    };
    return config[severity] || config.moderate;
  };

  const getAlertTypeIcon = (type: string) => {
    const icons: Record<string, string> = {
      cyclone: '🌀', flood: '🌊', earthquake: '🌍', tsunami: '🌊',
      heatwave: '🔥', storm: '⛈️', landslide: '🏔️', fire: '🔥', general: '⚠️',
    };
    return icons[type] || '⚠️';
  };

  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  const getSourceLabel = (source: string) => {
    const labels: Record<string, string> = {
      ndma: 'NDMA', imd: 'IMD', usgs: 'USGS', openweather: 'Weather', manual: 'Local',
    };
    return labels[source] || source.toUpperCase();
  };

  return (
    <div className="min-h-screen bg-gradient-dashboard p-4 pb-16">
      <div className="max-w-2xl mx-auto space-y-5">

        {/* Header */}
        <div className="text-center pt-2">
          <h1 className="text-2xl font-bold text-primary mb-1">Emergency Portal</h1>
          <p className="text-sm text-muted-foreground">
            {userPosition
              ? `📍 Location acquired (${userPosition.source})`
              : '🔍 Detecting your location...'
            }
          </p>
        </div>

        {/* Weather Strip */}
        {weather && (
          <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-card border shadow-sm">
            <div className="flex items-center gap-3">
              <div className="text-2xl">
                {weather.icon.includes('01') ? '☀️' :
                 weather.icon.includes('02') ? '⛅' :
                 weather.icon.includes('03') || weather.icon.includes('04') ? '☁️' :
                 weather.icon.includes('09') || weather.icon.includes('10') ? '🌧️' :
                 weather.icon.includes('11') ? '⛈️' :
                 weather.icon.includes('13') ? '❄️' :
                 weather.icon.includes('50') ? '🌫️' : '🌤️'}
              </div>
              <div>
                <p className="font-semibold text-sm">{weather.city} · {weather.temp}°C</p>
                <p className="text-xs text-muted-foreground capitalize">{weather.description}</p>
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Droplets className="h-3 w-3" /> {weather.humidity}%
              </span>
              <span className="flex items-center gap-1">
                <Wind className="h-3 w-3" /> {weather.windSpeed} km/h
              </span>
              {weather.rainMm !== undefined && weather.rainMm > 0 && (
                <span className="flex items-center gap-1 text-blue-600 font-medium">
                  <Cloud className="h-3 w-3" /> {weather.rainMm.toFixed(1)} mm
                </span>
              )}
            </div>
          </div>
        )}

        {/* Active Alerts Banner */}
        {alerts.length > 0 && (
          <div
            onClick={() => setActiveTab('alerts')}
            className={`px-4 py-3 rounded-xl border-l-4 cursor-pointer transition-all hover:shadow-md ${
              getSeverityConfig(alerts[0].severity).border
            } ${getSeverityConfig(alerts[0].severity).bg}`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-lg">{getAlertTypeIcon(alerts[0].type)}</span>
                <div>
                  <p className={`font-semibold text-sm ${getSeverityConfig(alerts[0].severity).text}`}>
                    {alerts[0].title}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {alerts[0].source === 'usgs' ? 'USGS' : alerts[0].source === 'ndma' ? 'NDMA SACHET' : 'Weather'} · {timeAgo(alerts[0].issuedAt)}
                  </p>
                </div>
              </div>
              {alerts.length > 1 && (
                <Badge variant="destructive" className="text-xs">
                  +{alerts.length - 1} more
                </Badge>
              )}
            </div>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="flex bg-secondary rounded-xl p-1">
          {[
            { id: 'sos' as const, label: '🆘 SOS' },
            { id: 'shelters' as const, label: '🏠 Shelters' },
            { id: 'map' as const, label: '🗺️ Map' },
            { id: 'alerts' as const, label: `🔔 Alerts${alerts.length > 0 ? ` (${alerts.length})` : ''}` },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === tab.id
                  ? 'bg-background shadow-sm text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === 'sos' && (
          <div className="space-y-5">
            <Card className="card-elevated">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center text-lg">
                  <AlertTriangle className="h-5 w-5 mr-2 text-red-500" />
                  Emergency SOS
                </CardTitle>
              </CardHeader>
              <CardContent>
                <SOSButton />
              </CardContent>
            </Card>

            {/* Emergency Helplines — Real Government Numbers */}
            <Card className="card-elevated">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center text-lg">
                  <Phone className="h-5 w-5 mr-2" />
                  Emergency Helplines
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-1">
                  Verified government numbers — tap to call
                </p>
              </CardHeader>
              <CardContent>
                <div className="grid gap-2">
                  {EMERGENCY_HELPLINES.slice(0, 8).map((helpline, index) => (
                    <a
                      key={index}
                      href={`tel:${helpline.number}`}
                      className="flex items-center justify-between p-3 rounded-xl bg-secondary hover:bg-secondary/80 transition-all active:scale-[0.98]"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-xl">{helpline.icon}</span>
                        <div>
                          <p className="font-medium text-sm">{helpline.name}</p>
                          <p className="text-xs text-muted-foreground">{helpline.description}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="text-sm font-mono text-muted-foreground">{helpline.number}</span>
                        <Phone className="h-4 w-4 text-primary" />
                      </div>
                    </a>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'shelters' && (
          <Card className="card-elevated">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center text-lg">
                <Navigation className="h-5 w-5 mr-2" />
                Nearest Rescue Centers
              </CardTitle>
            </CardHeader>
            <CardContent>
              <NearestShelterFinder />
            </CardContent>
          </Card>
        )}

        {activeTab === 'map' && (
          <Card className="card-elevated">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center text-lg">
                <MapPin className="h-5 w-5 mr-2" />
                Evacuation Map
              </CardTitle>
            </CardHeader>
            <CardContent>
              <EmergencyMap
                height="60vh"
                showSOS={false}
                onCenterSelect={(centerId) => {
                  console.log('Navigate to center:', centerId);
                }}
              />
            </CardContent>
          </Card>
        )}

        {activeTab === 'alerts' && (
          <div className="space-y-4">
            {/* Weather Card */}
            {weather && (
              <Card className="card-elevated">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center text-lg">
                    <Cloud className="h-5 w-5 mr-2" />
                    Current Weather — {weather.city}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="p-3 rounded-lg bg-secondary text-center">
                      <Thermometer className="h-5 w-5 mx-auto mb-1 text-orange-500" />
                      <p className="text-xl font-bold">{weather.temp}°C</p>
                      <p className="text-xs text-muted-foreground">Feels like {weather.feelsLike}°C</p>
                    </div>
                    <div className="p-3 rounded-lg bg-secondary text-center">
                      <Droplets className="h-5 w-5 mx-auto mb-1 text-blue-500" />
                      <p className="text-xl font-bold">{weather.humidity}%</p>
                      <p className="text-xs text-muted-foreground">Humidity</p>
                    </div>
                    <div className="p-3 rounded-lg bg-secondary text-center">
                      <Wind className="h-5 w-5 mx-auto mb-1 text-cyan-500" />
                      <p className="text-xl font-bold">{weather.windSpeed}</p>
                      <p className="text-xs text-muted-foreground">km/h Wind</p>
                    </div>
                    <div className="p-3 rounded-lg bg-secondary text-center">
                      <Eye className="h-5 w-5 mx-auto mb-1 text-gray-500" />
                      <p className="text-xl font-bold">{(weather.visibility / 1000).toFixed(1)}</p>
                      <p className="text-xs text-muted-foreground">km Visibility</p>
                    </div>
                  </div>
                  {weather.rainMm !== undefined && weather.rainMm > 0 && (
                    <div className="mt-3 p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800">
                      <p className="text-sm text-blue-700 dark:text-blue-400 font-medium">
                        🌧️ Active Rainfall: {weather.rainMm.toFixed(1)} mm/hr
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Alert Feed */}
            <Card className="card-elevated">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center text-lg">
                    <Radio className="h-5 w-5 mr-2 text-red-500" />
                    Disaster Alerts
                  </CardTitle>
                  {loading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Sources: USGS · NDMA SACHET · IMD · OpenWeatherMap
                </p>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {alerts.map((alert) => {
                    const config = getSeverityConfig(alert.severity);
                    return (
                      <div
                        key={alert.id}
                        className={`p-3 rounded-lg border-l-4 ${config.border} ${config.bg}`}
                      >
                        <div className="flex items-start justify-between mb-1">
                          <div className="flex items-center gap-2">
                            <span className="text-lg">{getAlertTypeIcon(alert.type)}</span>
                            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${config.badge}`}>
                              {alert.severity.toUpperCase()}
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-secondary font-medium">
                              {getSourceLabel(alert.source)}
                            </span>
                          </div>
                          <span className="text-[10px] text-muted-foreground">{timeAgo(alert.issuedAt)}</span>
                        </div>
                        <p className={`font-semibold text-sm ${config.text}`}>{alert.title}</p>
                        <p className="text-sm text-foreground/80 mt-1">{alert.description}</p>
                        {alert.region && (
                          <p className="text-xs text-muted-foreground mt-1">📍 {alert.region}</p>
                        )}
                        {alert.url && (
                          <a
                            href={alert.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-primary hover:underline mt-1 inline-block"
                          >
                            View details ↗
                          </a>
                        )}
                      </div>
                    );
                  })}

                  {alerts.length === 0 && !loading && (
                    <div className="text-center py-6 text-muted-foreground">
                      <Shield className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">No active alerts for {selectedCity}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* All Helplines */}
            <Card className="card-elevated">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center text-lg">
                  <Phone className="h-5 w-5 mr-2" />
                  All Emergency Helplines
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-2">
                  {EMERGENCY_HELPLINES.map((helpline, index) => (
                    <a
                      key={index}
                      href={`tel:${helpline.number}`}
                      className="flex items-center justify-between p-2.5 rounded-lg bg-secondary hover:bg-secondary/80 transition-all"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="text-lg">{helpline.icon}</span>
                        <div>
                          <p className="font-medium text-xs">{helpline.name}</p>
                          <p className="text-[10px] text-muted-foreground">{helpline.description}</p>
                        </div>
                      </div>
                      <span className="text-xs font-mono text-muted-foreground">{helpline.number}</span>
                    </a>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

      </div>
    </div>
  );
};

export default CitizenInterface;