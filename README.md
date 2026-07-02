<div align="center">
  <img src="src/assets/logo.png" alt="Auralith Logo" width="140" />
  <h1>AURALITH</h1>
  <h3>When Disasters Strike, Every Second Counts.</h3>
  <p><em>AI-Driven Disaster Evacuation System — Real-time SOS, Dynamic Rerouting, and Offline-First Architecture with Military-Grade Encryption</em></p>

  <p>
    <a href="https://auralith-evacuation.netlify.app/"><img src="https://img.shields.io/badge/🌐_LIVE_DEMO-auralith--evacuation.netlify.app-00C7B7?style=for-the-badge&logo=netlify&logoColor=white" alt="Live Demo" /></a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/SIH_2025-SIH25139-0a66c2?style=flat-square&logo=data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+PHBhdGggZmlsbD0id2hpdGUiIGQ9Ik0xMiAyQzYuNDggMiAyIDYuNDggMiAxMnM0LjQ4IDEwIDEwIDEwIDEwLTQuNDggMTAtMTBTMTcuNTIgMiAxMiAyem0tMSAxNkg5di02aDJ2NnptMCAtOEg5VjhoMnYyeiIvPjwvc3ZnPg==" alt="SIH 2025" />
    <img src="https://img.shields.io/badge/Team-Auralith_(SIH250316)-ff6b35?style=flat-square" alt="Team" />
    <img src="https://img.shields.io/badge/Theme-Disaster_Management-dc2626?style=flat-square" alt="Theme" />
    <img src="https://img.shields.io/badge/PWA-Offline_Ready-5a0fc8?style=flat-square&logo=pwa&logoColor=white" alt="PWA" />
    <img src="https://img.shields.io/badge/Encryption-AES--256--GCM-16a34a?style=flat-square&logo=letsencrypt&logoColor=white" alt="Encryption" />
    <img src="https://img.shields.io/badge/TypeScript-100%25-3178c6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  </p>
</div>

<br />

> **In 2023, natural disasters displaced 26.4 million people worldwide.** Most evacuation systems still rely on static PDF maps and manual radio coordination. Auralith exists to change that.

---

## 🎯 The Problem

During floods, earthquakes, and cyclones — **communication infrastructure collapses first**. Cell towers go down. Internet vanishes. Yet this is precisely when stranded citizens need real-time guidance the most.

Current systems fail because they:
- ❌ Require stable internet to function
- ❌ Use static, pre-planned evacuation routes that don't adapt to real-time hazards
- ❌ Have no mechanism for citizens to signal distress with location data
- ❌ Lack a centralized command view for rescue coordination

## 💡 The Solution

**Auralith is a Progressive Web App (PWA) that works even when the internet doesn't.**

It provides a **dual-interface architecture**: a **Citizen Portal** for stranded users to send SOS signals and navigate to the nearest shelter, and a **Command Center Dashboard** for rescue coordinators to dispatch teams based on real-time severity data — all encrypted end-to-end with **AES-256-GCM**.

<div align="center">
  <table>
    <tr>
      <td align="center"><strong>🆘 Citizen sends SOS</strong><br/><sub>GPS captured, encrypted, queued offline</sub></td>
      <td align="center">→</td>
      <td align="center"><strong>📡 Device comes online</strong><br/><sub>Auto-syncs to Supabase backend</sub></td>
      <td align="center">→</td>
      <td align="center"><strong>🏢 Command Center receives</strong><br/><sub>Real-time WebSocket push to dashboard</sub></td>
      <td align="center">→</td>
      <td align="center"><strong>🚑 Team dispatched</strong><br/><sub>Dynamic route avoiding hazard zones</sub></td>
    </tr>
  </table>
</div>

---

## ✨ Key Features

### 🆘 Citizen Portal — *For people in danger*
| Feature | Description |
|---------|-------------|
| **SOS Button** | 3-second hold-to-activate with GPS capture, severity classification (Critical/High/Medium/Low), family size, and special needs |
| **Nearest Shelter Finder** | Real-time distance calculation using OSRM road-network routing, live capacity/occupancy bars, one-tap navigation |
| **Offline SOS Queue** | Signals encrypted with AES-256-GCM and stored in IndexedDB. Auto-synced when connectivity returns |
| **Live Disaster Alerts** | Real-time earthquake data (USGS), weather warnings (OpenWeatherMap), and NDMA seasonal advisories |
| **Emergency Helplines** | 15 verified government helplines with one-tap dialing (NDRF, SDRF, 112, 108, etc.) |

### 🏢 Command Center — *For rescue coordinators*
| Feature | Description |
|---------|-------------|
| **Live SOS Feed** | Priority-sorted signals with severity color-coding and status filtering |
| **Dispatch Management** | Assign rescue teams, update status, mark operations as resolved |
| **Emergency Map** | Real-time overlay of all active SOS signals, rescue centers, blocked routes, and danger zones |
| **Statistics Dashboard** | Active alerts, people helped, teams deployed, shelter capacity at a glance |
| **Real-time Sync** | Supabase PostgreSQL + WebSockets for instant signal delivery |

### 🔒 Security Architecture — *Military-grade by design*
| Layer | Implementation |
|-------|---------------|
| **Data at Rest** | AES-256-GCM encryption via Web Crypto API (PBKDF2, 600K iterations, device-bound salt) |
| **Data Integrity** | HMAC-SHA256 verification on every read — tampered records are silently rejected |
| **Rate Limiting** | Sliding-window algorithm: max 3 SOS submissions per 5 minutes per device |
| **Input Sanitization** | HTML entity encoding, script injection stripping, max-length enforcement |
| **Network Hardening** | HSTS, CSP, X-Frame-Options DENY, CORS restrictions, attack-path blocking (wp-admin, phpMyAdmin, xmlrpc) |
| **Backend Security** | Supabase Row Level Security (RLS) — citizens can INSERT but cannot read others' signals |

### 🌐 Offline-First Architecture
| Component | Offline Behavior |
|-----------|-----------------|
| **UI Shell** | Served from Service Worker cache — app loads without any network |
| **Map Tiles** | OpenStreetMap tiles cached via Workbox CacheFirst strategy (up to 1000 tiles, 30-day TTL) |
| **SOS Signals** | Encrypted → IndexedDB → auto-synced on `navigator.onLine` event |
| **Routing** | Falls back to Haversine distance estimation with disaster-speed travel time |
| **Alerts** | Last-known alerts cached locally; seasonal NDMA advisories work fully offline |

---

## 🛠️ Tech Stack

```
┌─────────────────────────────────────────────────────────────────┐
│  Frontend        React 18 · TypeScript · Vite                   │
│  UI Framework    shadcn/ui · Tailwind CSS · Radix UI            │
│  State           Zustand (lightweight, TypeScript-first)        │
│  Maps            Leaflet · React-Leaflet · OpenStreetMap        │
│  Routing Engine  OSRM (Open Source Routing Machine)             │
│  Offline         Workbox · Service Workers · IndexedDB · PWA    │
│  Backend         Supabase (PostgreSQL + Realtime WebSockets)    │
│  Encryption      Web Crypto API (AES-256-GCM · PBKDF2 · HMAC)  │
│  Data Sources    USGS · OpenWeatherMap · NDMA · ipapi.co        │
│  Deployment      Netlify (CDN + Edge · CI/CD from GitHub)       │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🏗️ System Architecture

```
                          ┌──────────────────────────┐
                          │     CITIZEN DEVICE        │
                          │  ┌────────────────────┐   │
                          │  │  SOS Button (GPS)   │   │
                          │  │  Shelter Finder     │   │
                          │  │  Evacuation Map     │   │
                          │  └─────────┬──────────┘   │
                          │            │               │
                          │  ┌─────────▼──────────┐   │
                          │  │ AES-256-GCM Encrypt │   │
                          │  │ + HMAC Integrity    │   │
                          │  └─────────┬──────────┘   │
                          │            │               │
                          │  ┌─────────▼──────────┐   │
                          │  │   IndexedDB Queue   │   │
                          │  │  (Encrypted @Rest)  │   │
                          │  └─────────┬──────────┘   │
                          └────────────┼──────────────┘
                                       │
                          ╔════════════╧═══════════╗
                          ║  navigator.onLine?     ║
                          ║  ✓ Auto-sync to cloud  ║
                          ║  ✗ Stay queued locally  ║
                          ╚════════════╤═══════════╝
                                       │
                          ┌────────────▼──────────────┐
                          │     SUPABASE BACKEND       │
                          │  ┌──────────────────────┐  │
                          │  │  PostgreSQL + RLS     │  │
                          │  │  Row Level Security   │  │
                          │  │  INSERT only (anon)   │  │
                          │  │  SELECT (auth only)   │  │
                          │  └──────────┬───────────┘  │
                          │             │ WebSocket     │
                          └─────────────┼──────────────┘
                                        │
                          ┌─────────────▼──────────────┐
                          │    COMMAND CENTER           │
                          │  ┌────────────────────┐    │
                          │  │ Live SOS Feed       │    │
                          │  │ Dispatch Management │    │
                          │  │ Emergency Map       │    │
                          │  │ Statistics Panel    │    │
                          │  └────────────────────┘    │
                          └────────────────────────────┘
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** ≥ 18
- **npm** ≥ 9

### Quick Start

```bash
# Clone
git clone https://github.com/Assxmption/auralith-evacuation.git
cd auralith-evacuation

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Add your OpenWeatherMap API key (free tier: https://openweathermap.org/api)

# Start development server
npm run dev
```

The app launches at `http://localhost:8080`.

### Production Build

```bash
npm run build    # Optimized chunks, PWA service worker generated
npm run preview  # Preview production build locally
```

---

## 📊 Live Data Sources

| Source | Data | Update Frequency |
|--------|------|---------|
| 🌍 **USGS Earthquake API** | Real-time seismic events (M2.5+) | Every 15 minutes |
| 🌦️ **OpenWeatherMap** | Weather warnings, alerts, conditions | Per-request (cached 30 min) |
| 🇮🇳 **NDMA / IDRN** | Seasonal disaster advisories, rescue center locations | Curated dataset |
| 🗺️ **OpenStreetMap** | Base map tiles (cached for offline use) | Real-time |
| 🛣️ **OSRM** | Road-network routing with turn-by-turn directions | Real-time |
| 📍 **ipapi.co** | IP-based geolocation fallback | On GPS failure |

---

## 📁 Project Structure

```
auralith/
├── public/
│   ├── _headers              # Netlify security headers (HSTS, CSP, etc.)
│   ├── icons/                # PWA icons (192px, 512px)
│   ├── manifest.json         # PWA manifest
│   ├── robots.txt
│   └── security.txt          # Security disclosure policy
├── src/
│   ├── components/
│   │   ├── ui/               # shadcn/ui component library
│   │   ├── CitizenInterface  # 🆘 Public emergency portal
│   │   ├── Dashboard         # 🏢 Command center
│   │   ├── MyMap             # 🗺️ Leaflet emergency map
│   │   ├── SOSButton         # GPS capture + encryption
│   │   ├── NearestShelterFinder
│   │   ├── AlertsSidebar     # Live disaster alerts
│   │   ├── OfflineIndicator  # Online/offline status
│   │   └── Navigation, Sidebar
│   ├── lib/
│   │   ├── security.ts       # 🔒 AES-256-GCM, HMAC, rate limiting
│   │   ├── offlineStorage.ts # 💾 Encrypted IndexedDB + auto-sync
│   │   ├── supabaseClient.ts # ☁️ Cloud sync + Realtime
│   │   ├── disasterAlerts.ts # 🌍 USGS, OWM, NDMA integration
│   │   ├── pathfinding.ts    # 🛣️ OSRM + Haversine fallback
│   │   └── geolocation.ts    # 📍 GPS + IP fallback
│   ├── store/
│   │   └── useAppStore.ts    # Zustand + Supabase Realtime
│   └── data/
│       └── rescueCenters.ts  # 19 centers across 3 cities
├── supabase_schema.sql       # Backend schema + RLS policies
├── netlify.toml              # Deploy config + security redirects
├── vite.config.ts            # PWA + Workbox + chunk optimization
└── .env.example              # Environment variable template
```

---

## 🗺️ Rescue Center Coverage

| City | Shelters | Hospitals | Fire Stations | NDRF/Staging | Total |
|------|:--------:|:---------:|:-------------:|:-----------:|:-----:|
| **Pune** | 2 | 2 | 1 | 2 | 7 |
| **Mumbai** | 1 | 2 | 1 | 2 | 6 |
| **Delhi** | 1 | 3 | — | 2 | 6 |
| **Total** | **4** | **7** | **2** | **6** | **19** |

---

## 🗺️ Roadmap

- [x] Dual-interface Citizen Portal + Command Center
- [x] SOS with GPS, severity, family size, special needs
- [x] OSRM dynamic routing with hazard avoidance
- [x] Offline-first PWA with Service Worker + IndexedDB
- [x] AES-256-GCM encryption at rest with HMAC integrity
- [x] Live USGS earthquake feed + OpenWeatherMap alerts
- [x] 15 verified emergency helplines
- [x] Workbox tile caching for offline maps
- [x] Rate limiting + input sanitization
- [x] Supabase Realtime backend architecture
- [ ] Multi-language support (Hindi, Marathi, Tamil, Bengali)
- [ ] Push notifications for evacuation zone changes
- [ ] ML-based crowd density prediction for shelter routing
- [ ] Integration with Aadhaar-based family reunification
- [ ] Drone-based connectivity relay for zero-coverage zones

---

## 👥 Team Auralith

**Team ID**: SIH250316 — Smart India Hackathon 2025

---

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.

---

<div align="center">
  <br />
  <strong>Built with urgency. Designed for resilience. Engineered to save lives.</strong>
  <br /><br />
  <a href="https://auralith-evacuation.netlify.app/">
    <img src="https://img.shields.io/badge/Try_It_Live-auralith--evacuation.netlify.app-00C7B7?style=for-the-badge&logo=netlify&logoColor=white" alt="Try Auralith Live" />
  </a>
  <br /><br />
  <sub>If this project helped you or inspired you, consider giving it a ⭐</sub>
</div>
