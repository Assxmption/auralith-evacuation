<div align="center">
  <img src="src/assets/logo.png" alt="Auralith Logo" width="120" />
  <h1>AURALITH</h1>
  <p><strong>AI-Driven Disaster Evacuation System with Dynamic Rerouting & Offline Support</strong></p>
  
  <p>
    <a href="https://auralith-autoevacuation.netlify.app/">🌐 Live Demo</a> •
    <a href="#features">✨ Features</a> •
    <a href="#tech-stack">🛠️ Tech Stack</a> •
    <a href="#architecture">🏗️ Architecture</a> •
    <a href="#getting-started">🚀 Getting Started</a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/SIH_2025-SIH25139-blue?style=flat-square" alt="SIH 2025" />
    <img src="https://img.shields.io/badge/Team-Auralith_(SIH250316)-orange?style=flat-square" alt="Team" />
    <img src="https://img.shields.io/badge/Theme-Disaster_Management-red?style=flat-square" alt="Theme" />
    <img src="https://img.shields.io/badge/Category-Software-green?style=flat-square" alt="Category" />
  </p>
</div>

---

## Problem Statement

> **SIH25139**: A disaster evacuation mobile system integrating **dynamic rerouting** and **offline support** (Student Innovation)

Current disaster evacuation systems rely on **static plans** and **manual coordination**, leading to delays, congestion, and casualties. Rural and low-connectivity areas are disproportionately affected due to lack of real-time guidance.

## Solution

Auralith is a **Progressive Web App (PWA)** that provides:

1. **Real-time dynamic evacuation routing** using OSRM road-network pathfinding with hazard-aware route avoidance
2. **Offline-first architecture** — works without internet via Service Workers, IndexedDB, and cached map data
3. **Dual-interface design** — Citizen Portal for stranded users + Command Center for rescue coordinators
4. **GPS-based SOS** with severity classification, family size, and special needs capture
5. **Live rescue coordination** with dispatch management and real-time signal tracking

---

## Features

### 🆘 Citizen Portal
- **SOS Button** — 3-second hold-to-activate with GPS capture, offline queue (IndexedDB), and haptic feedback
- **Nearest Shelter Finder** — Real-time distance calculation, capacity indicators, occupancy bars, and one-tap navigation
- **Evacuation Map** — Color-coded rescue centers, blocked routes, danger zones, and route overlays
- **Emergency Contacts** — One-tap dial links to 112, 108, 101, 100, and NDRF

### 🏢 Command Center Dashboard
- **Live SOS Feed** — Priority-sorted (critical → low) with status filtering (pending/dispatched/resolved)
- **Dispatch Management** — Assign rescue teams and mark operations as resolved
- **Emergency Map** — All active SOS signals, rescue centers, and blocked routes on one map
- **Real-time Stats** — Active alerts, people helped, teams deployed, shelter capacity

### 🌐 Offline Support
- **PWA** — Installable on mobile, works without internet
- **IndexedDB** — Pending SOS signals stored locally, synced when back online
- **Offline Routing** — Haversine distance fallback when OSRM is unreachable
- **Online/Offline Indicator** — Visual status banner with pending sync count

### 🗺️ Dynamic Rerouting
- **OSRM Integration** — Real road-network routing via Open Source Routing Machine
- **Hazard Avoidance** — Routes avoid flooded, blocked, and restricted road segments
- **Multi-destination** — Finds the nearest N shelters by actual driving distance (not straight-line)
- **Haversine Fallback** — Offline distance estimation with disaster-speed travel time

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18, TypeScript, Vite |
| **UI** | shadcn/ui, Tailwind CSS, Radix UI |
| **State** | Zustand (lightweight, TypeScript-first) |
| **Maps** | Leaflet + React-Leaflet + OpenStreetMap |
| **Routing** | OSRM (Open Source Routing Machine) API |
| **Offline** | Service Workers, IndexedDB, PWA Manifest |
| **Geolocation** | Navigator.geolocation API + IP fallback |
| **Charts** | Recharts |

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    AURALITH PWA                         │
├──────────────────┬──────────────────────────────────────┤
│  Citizen Portal  │     Command Center Dashboard        │
│  ┌────────────┐  │  ┌────────────┐  ┌───────────────┐  │
│  │ SOS Button │  │  │ Live Feed  │  │ Dispatch Mgmt │  │
│  │ GPS Capture│  │  │ SOS Signals│  │ Team Assign   │  │
│  └──────┬─────┘  │  └──────┬─────┘  └───────┬───────┘  │
│         │        │         │                │           │
│  ┌──────▼─────┐  │  ┌──────▼────────────────▼───────┐  │
│  │  Shelter   │  │  │     Emergency Map             │  │
│  │  Finder    │  │  │  (Leaflet + OSM + Markers)    │  │
│  └──────┬─────┘  │  └──────┬────────────────────────┘  │
├─────────┼────────┴─────────┼────────────────────────────┤
│         │    Shared Infrastructure                      │
│  ┌──────▼──────────────────▼───────┐                    │
│  │     Zustand Store               │                    │
│  │  (User, SOS, Centers, Routes)   │                    │
│  └──────┬──────────────────┬───────┘                    │
│  ┌──────▼─────┐    ┌───────▼──────┐                     │
│  │ Geolocation│    │  Pathfinding │                     │
│  │  GPS / IP  │    │ OSRM / A*   │                     │
│  └──────┬─────┘    └───────┬──────┘                     │
│  ┌──────▼──────────────────▼───────┐                    │
│  │     IndexedDB (Offline)         │                    │
│  │  Pending SOS | Cached Data      │                    │
│  └─────────────────────────────────┘                    │
└─────────────────────────────────────────────────────────┘
```

---

## Getting Started

### Prerequisites

- Node.js ≥ 18
- npm ≥ 9

### Installation

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/auralith.git
cd auralith

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env.local

# Start development server
npm run dev
```

The app will be available at `http://localhost:8080`.

### Building for Production

```bash
npm run build
npm run preview
```

---

## Project Structure

```
auralith/
├── public/
│   ├── manifest.json          # PWA manifest
│   └── robots.txt
├── src/
│   ├── assets/                # Logo and images
│   ├── components/
│   │   ├── ui/                # shadcn/ui components
│   │   ├── AlertsSidebar.tsx   # Live alerts panel
│   │   ├── CitizenInterface.tsx# Public emergency portal
│   │   ├── Dashboard.tsx       # Command center
│   │   ├── MyMap.tsx           # Emergency map (Leaflet)
│   │   ├── Navigation.tsx      # Top navigation bar
│   │   ├── NearestShelterFinder.tsx
│   │   ├── OfflineIndicator.tsx
│   │   ├── SOSButton.tsx       # Emergency SOS with GPS
│   │   └── Sidebar.tsx         # City/region selector
│   ├── data/
│   │   └── rescueCenters.ts    # Rescue center database
│   ├── hooks/                  # Custom React hooks
│   ├── lib/
│   │   ├── geolocation.ts      # GPS + IP fallback
│   │   ├── offlineStorage.ts   # IndexedDB wrapper
│   │   ├── pathfinding.ts      # OSRM + Haversine routing
│   │   └── utils.ts
│   ├── pages/
│   │   ├── Index.tsx
│   │   └── NotFound.tsx
│   ├── store/
│   │   └── useAppStore.ts      # Zustand global state
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css               # Design system tokens
├── .env.example
├── package.json
├── tailwind.config.ts
├── tsconfig.json
└── vite.config.ts
```

---

## Data Sources

| Source | Usage |
|--------|-------|
| OpenStreetMap | Base map tiles |
| OSRM | Road network routing |
| NDMA / IDRN | Rescue center locations (curated) |
| Navigator.geolocation | User GPS position |
| ipapi.co | IP-based geolocation fallback |

---

## Rescue Center Coverage

| City | Shelters | Hospitals | Fire Stations | NDRF/Staging | Total |
|------|----------|-----------|---------------|-------------|-------|
| Pune | 2 | 2 | 1 | - | 7 |
| Mumbai | 1 | 2 | - | 2 | 6 |
| Delhi | 1 | 3 | - | 2 | 6 |

---

## Team

**Team Auralith** (SIH250316) — Smart India Hackathon 2025

---

## License

MIT License — see [LICENSE](LICENSE) for details.
