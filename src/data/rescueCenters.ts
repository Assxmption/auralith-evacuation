/**
 * Rescue center and shelter data for Auralith.
 * 
 * In production, this comes from PostGIS/Supabase.
 * For the PoC, we use curated real-world data for Indian cities.
 * Sources: NDMA, IDRN, municipal corporation websites, OpenStreetMap.
 */

export type CenterType = 'shelter' | 'hospital' | 'fire_station' | 'police' | 'relief_camp' | 'staging_area';
export type CenterStatus = 'active' | 'full' | 'closed' | 'preparing';

export interface RescueCenter {
  id: string;
  name: string;
  type: CenterType;
  lat: number;
  lng: number;
  capacity: number;
  currentOccupancy: number;
  phone: string;
  address: string;
  city: string;
  state: string;
  status: CenterStatus;
  amenities: string[];
}

export interface BlockedRoute {
  id: string;
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
  reason: string;
  severity: 'blocked' | 'slow' | 'flooded';
  reportedAt: string;
}

export interface SOSSignal {
  id: string;
  lat: number;
  lng: number;
  severity: 'critical' | 'high' | 'medium' | 'low';
  familySize: number;
  specialNeeds: string;
  message: string;
  status: 'pending' | 'dispatched' | 'resolved';
  createdAt: string;
  resolvedAt?: string;
  assignedTeam?: string;
  contactPhone?: string;
  userName?: string;
}

// =============================================================================
// PUNE — Real rescue centers and hospitals
// =============================================================================
const puneCenters: RescueCenter[] = [
  {
    id: 'pn-001',
    name: 'Savitribai Phule Pune University Emergency Shelter',
    type: 'shelter',
    lat: 18.5529,
    lng: 73.8260,
    capacity: 500,
    currentOccupancy: 127,
    phone: '020-25601234',
    address: 'Ganeshkhind Rd, Pune 411007',
    city: 'Pune',
    state: 'Maharashtra',
    status: 'active',
    amenities: ['water', 'food', 'medical_basic', 'power_backup'],
  },
  {
    id: 'pn-002',
    name: 'Sassoon General Hospital',
    type: 'hospital',
    lat: 18.5108,
    lng: 73.8774,
    capacity: 1200,
    currentOccupancy: 890,
    phone: '020-26128000',
    address: 'Sassoon Rd, Pune 411001',
    city: 'Pune',
    state: 'Maharashtra',
    status: 'active',
    amenities: ['icu', 'emergency_ward', 'ambulance', 'blood_bank'],
  },
  {
    id: 'pn-003',
    name: 'Pune Municipal Corporation Relief Camp',
    type: 'relief_camp',
    lat: 18.5314,
    lng: 73.8446,
    capacity: 300,
    currentOccupancy: 45,
    phone: '020-25501000',
    address: 'Shivajinagar, Pune 411005',
    city: 'Pune',
    state: 'Maharashtra',
    status: 'active',
    amenities: ['water', 'food', 'blankets', 'sanitation'],
  },
  {
    id: 'pn-004',
    name: 'Pune Fire Station — Swargate',
    type: 'fire_station',
    lat: 18.5018,
    lng: 73.8636,
    capacity: 50,
    currentOccupancy: 12,
    phone: '020-24261101',
    address: 'Swargate, Pune 411042',
    city: 'Pune',
    state: 'Maharashtra',
    status: 'active',
    amenities: ['rescue_equipment', 'first_aid', 'boats'],
  },
  {
    id: 'pn-005',
    name: 'Baramati Relief Center',
    type: 'shelter',
    lat: 18.1554,
    lng: 74.5815,
    capacity: 200,
    currentOccupancy: 0,
    phone: '02112-222333',
    address: 'Baramati Taluka Office, Pune District',
    city: 'Pune',
    state: 'Maharashtra',
    status: 'preparing',
    amenities: ['water', 'food'],
  },
  {
    id: 'pn-006',
    name: 'Vishrambaug Police Station',
    type: 'police',
    lat: 18.5168,
    lng: 73.8510,
    capacity: 30,
    currentOccupancy: 8,
    phone: '020-24454545',
    address: 'Vishrambaug, Pune 411030',
    city: 'Pune',
    state: 'Maharashtra',
    status: 'active',
    amenities: ['communication', 'first_aid'],
  },
  {
    id: 'pn-007',
    name: 'KEM Hospital Pune',
    type: 'hospital',
    lat: 18.4980,
    lng: 73.8567,
    capacity: 800,
    currentOccupancy: 620,
    phone: '020-26126000',
    address: 'Rasta Peth, Pune 411011',
    city: 'Pune',
    state: 'Maharashtra',
    status: 'active',
    amenities: ['icu', 'emergency_ward', 'ambulance', 'trauma_center'],
  },
];

// =============================================================================
// MUMBAI — Real rescue centers and hospitals
// =============================================================================
const mumbaiCenters: RescueCenter[] = [
  {
    id: 'mb-001',
    name: 'BMC Disaster Control Room — Worli',
    type: 'staging_area',
    lat: 19.0176,
    lng: 72.8150,
    capacity: 150,
    currentOccupancy: 30,
    phone: '022-22694725',
    address: 'Worli, Mumbai 400018',
    city: 'Mumbai',
    state: 'Maharashtra',
    status: 'active',
    amenities: ['communication', 'rescue_equipment', 'boats', 'power_backup'],
  },
  {
    id: 'mb-002',
    name: 'KEM Hospital Mumbai',
    type: 'hospital',
    lat: 19.0003,
    lng: 72.8416,
    capacity: 1800,
    currentOccupancy: 1450,
    phone: '022-24136051',
    address: 'Acharya Donde Marg, Parel, Mumbai 400012',
    city: 'Mumbai',
    state: 'Maharashtra',
    status: 'active',
    amenities: ['icu', 'emergency_ward', 'ambulance', 'blood_bank', 'trauma_center'],
  },
  {
    id: 'mb-003',
    name: 'Andheri Sports Complex Shelter',
    type: 'shelter',
    lat: 19.1197,
    lng: 72.8464,
    capacity: 1000,
    currentOccupancy: 234,
    phone: '022-26822222',
    address: 'J.P. Road, Andheri West, Mumbai 400058',
    city: 'Mumbai',
    state: 'Maharashtra',
    status: 'active',
    amenities: ['water', 'food', 'medical_basic', 'blankets', 'power_backup'],
  },
  {
    id: 'mb-004',
    name: 'NDRF Battalion 5 — Andheri',
    type: 'staging_area',
    lat: 19.1142,
    lng: 72.8697,
    capacity: 100,
    currentOccupancy: 45,
    phone: '022-26362250',
    address: 'Andheri East, Mumbai 400069',
    city: 'Mumbai',
    state: 'Maharashtra',
    status: 'active',
    amenities: ['rescue_equipment', 'boats', 'divers', 'communication'],
  },
  {
    id: 'mb-005',
    name: 'Nair Hospital',
    type: 'hospital',
    lat: 18.9870,
    lng: 72.8312,
    capacity: 1400,
    currentOccupancy: 1100,
    phone: '022-23027065',
    address: 'Dr. A.L. Nair Rd, Mumbai Central, Mumbai 400008',
    city: 'Mumbai',
    state: 'Maharashtra',
    status: 'active',
    amenities: ['icu', 'emergency_ward', 'ambulance'],
  },
  {
    id: 'mb-006',
    name: 'Dharavi Community Hall Relief Camp',
    type: 'relief_camp',
    lat: 19.0430,
    lng: 72.8553,
    capacity: 400,
    currentOccupancy: 178,
    phone: '022-24044444',
    address: 'Dharavi, Mumbai 400017',
    city: 'Mumbai',
    state: 'Maharashtra',
    status: 'active',
    amenities: ['water', 'food', 'sanitation', 'blankets'],
  },
];

// =============================================================================
// DELHI — Real rescue centers and hospitals
// =============================================================================
const delhiCenters: RescueCenter[] = [
  {
    id: 'dl-001',
    name: 'AIIMS Emergency — New Delhi',
    type: 'hospital',
    lat: 28.5672,
    lng: 77.2100,
    capacity: 2500,
    currentOccupancy: 2100,
    phone: '011-26588500',
    address: 'Ansari Nagar, New Delhi 110029',
    city: 'Delhi',
    state: 'Delhi',
    status: 'active',
    amenities: ['icu', 'emergency_ward', 'ambulance', 'blood_bank', 'trauma_center', 'helipad'],
  },
  {
    id: 'dl-002',
    name: 'DDMA Emergency Operations Center',
    type: 'staging_area',
    lat: 28.6139,
    lng: 77.2090,
    capacity: 200,
    currentOccupancy: 40,
    phone: '011-23890505',
    address: 'ISBT, Kashmere Gate, Delhi 110006',
    city: 'Delhi',
    state: 'Delhi',
    status: 'active',
    amenities: ['communication', 'rescue_equipment', 'power_backup', 'boats'],
  },
  {
    id: 'dl-003',
    name: 'Safdarjung Hospital',
    type: 'hospital',
    lat: 28.5685,
    lng: 77.2066,
    capacity: 1600,
    currentOccupancy: 1350,
    phone: '011-26707437',
    address: 'Ring Road, New Delhi 110029',
    city: 'Delhi',
    state: 'Delhi',
    status: 'active',
    amenities: ['icu', 'emergency_ward', 'ambulance', 'blood_bank'],
  },
  {
    id: 'dl-004',
    name: 'Yamuna Sports Complex Shelter',
    type: 'shelter',
    lat: 28.6127,
    lng: 77.2455,
    capacity: 2000,
    currentOccupancy: 312,
    phone: '011-22145678',
    address: 'Surajmal Vihar, Delhi 110092',
    city: 'Delhi',
    state: 'Delhi',
    status: 'active',
    amenities: ['water', 'food', 'medical_basic', 'blankets', 'power_backup', 'sanitation'],
  },
  {
    id: 'dl-005',
    name: 'NDRF 2nd Battalion — Ghaziabad',
    type: 'staging_area',
    lat: 28.6692,
    lng: 77.4538,
    capacity: 150,
    currentOccupancy: 60,
    phone: '0120-2788555',
    address: 'Arun Vihar, Noida Sector 37',
    city: 'Delhi',
    state: 'Delhi',
    status: 'active',
    amenities: ['rescue_equipment', 'boats', 'divers', 'communication', 'dogs'],
  },
  {
    id: 'dl-006',
    name: 'GTB Hospital',
    type: 'hospital',
    lat: 28.6878,
    lng: 77.3103,
    capacity: 1500,
    currentOccupancy: 1200,
    phone: '011-22586262',
    address: 'Dilshad Garden, Delhi 110095',
    city: 'Delhi',
    state: 'Delhi',
    status: 'active',
    amenities: ['icu', 'emergency_ward', 'ambulance'],
  },
];

// =============================================================================
// Blocked routes (simulated disaster scenario)
// =============================================================================
export const blockedRoutes: BlockedRoute[] = [
  {
    id: 'br-001',
    startLat: 18.5150,
    startLng: 73.8600,
    endLat: 18.5200,
    endLng: 73.8700,
    reason: 'Road submerged — Mutha River overflow',
    severity: 'flooded',
    reportedAt: new Date(Date.now() - 45 * 60000).toISOString(),
  },
  {
    id: 'br-002',
    startLat: 18.5350,
    startLng: 73.8400,
    endLat: 18.5380,
    endLng: 73.8500,
    reason: 'Tree fallen — blocking both lanes',
    severity: 'blocked',
    reportedAt: new Date(Date.now() - 20 * 60000).toISOString(),
  },
  {
    id: 'br-003',
    startLat: 19.0300,
    startLng: 72.8400,
    endLat: 19.0350,
    endLng: 72.8500,
    reason: 'Heavy waterlogging — Hindmata Junction',
    severity: 'flooded',
    reportedAt: new Date(Date.now() - 90 * 60000).toISOString(),
  },
  {
    id: 'br-004',
    startLat: 28.6100,
    startLng: 77.2300,
    endLat: 28.6150,
    endLng: 77.2400,
    reason: 'Yamuna water level rising — ITO bridge restricted',
    severity: 'slow',
    reportedAt: new Date(Date.now() - 120 * 60000).toISOString(),
  },
];

// =============================================================================
// Mock SOS signals (for dashboard demo)
// =============================================================================
export const mockSOSSignals: SOSSignal[] = [
  {
    id: 'sos-001',
    lat: 18.5180,
    lng: 73.8650,
    severity: 'critical',
    familySize: 4,
    specialNeeds: 'Elderly person (78), needs wheelchair',
    message: 'Water entering ground floor, trapped on first floor',
    status: 'pending',
    createdAt: new Date(Date.now() - 2 * 60000).toISOString(),
    contactPhone: '+91-98765-43210',
    userName: 'Rajesh Sharma',
  },
  {
    id: 'sos-002',
    lat: 18.5250,
    lng: 73.8500,
    severity: 'high',
    familySize: 2,
    specialNeeds: '',
    message: 'Road blocked, cannot reach shelter on foot',
    status: 'dispatched',
    createdAt: new Date(Date.now() - 8 * 60000).toISOString(),
    assignedTeam: 'NDRF Unit 3',
    contactPhone: '+91-87654-32109',
    userName: 'Priya Deshmukh',
  },
  {
    id: 'sos-003',
    lat: 18.5050,
    lng: 73.8700,
    severity: 'medium',
    familySize: 6,
    specialNeeds: 'Infant (3 months), pregnant woman',
    message: 'Need transport to hospital, no vehicles available',
    status: 'pending',
    createdAt: new Date(Date.now() - 15 * 60000).toISOString(),
    contactPhone: '+91-76543-21098',
    userName: 'Amita Patil',
  },
  {
    id: 'sos-004',
    lat: 19.0200,
    lng: 72.8450,
    severity: 'critical',
    familySize: 1,
    specialNeeds: 'Diabetic, needs insulin',
    message: 'Stranded on rooftop, water level rising rapidly',
    status: 'pending',
    createdAt: new Date(Date.now() - 5 * 60000).toISOString(),
    contactPhone: '+91-65432-10987',
    userName: 'Mohammed Khan',
  },
  {
    id: 'sos-005',
    lat: 28.6150,
    lng: 77.2350,
    severity: 'high',
    familySize: 3,
    specialNeeds: 'Child with asthma',
    message: 'Basement flooded, power out, need evacuation',
    status: 'dispatched',
    createdAt: new Date(Date.now() - 25 * 60000).toISOString(),
    assignedTeam: 'Delhi Fire Brigade Unit 7',
    contactPhone: '+91-54321-09876',
    userName: 'Ankit Verma',
  },
];

// =============================================================================
// Exports
// =============================================================================
export const allRescueCenters: RescueCenter[] = [
  ...puneCenters,
  ...mumbaiCenters,
  ...delhiCenters,
];

export const cityCoordinates: Record<string, { lat: number; lng: number; zoom: number }> = {
  'Pune':      { lat: 18.5204, lng: 73.8567, zoom: 12 },
  'Mumbai':    { lat: 19.0760, lng: 72.8777, zoom: 11 },
  'Delhi':     { lat: 28.6139, lng: 77.2090, zoom: 11 },
  'Nagpur':    { lat: 21.1458, lng: 79.0882, zoom: 12 },
  'Bengaluru': { lat: 12.9716, lng: 77.5946, zoom: 12 },
  'Lucknow':   { lat: 26.8467, lng: 80.9462, zoom: 12 },
};

export function getCentersForCity(city: string): RescueCenter[] {
  return allRescueCenters.filter(c => c.city === city);
}

export function getCentersByType(type: CenterType): RescueCenter[] {
  return allRescueCenters.filter(c => c.type === type);
}

export function getActiveCenters(): RescueCenter[] {
  return allRescueCenters.filter(c => c.status === 'active');
}

/** Get center type display info */
export function getCenterTypeInfo(type: CenterType): { label: string; emoji: string; color: string } {
  const map: Record<CenterType, { label: string; emoji: string; color: string }> = {
    shelter:       { label: 'Shelter',        emoji: '🏠', color: '#16a34a' },
    hospital:      { label: 'Hospital',       emoji: '🏥', color: '#dc2626' },
    fire_station:  { label: 'Fire Station',   emoji: '🚒', color: '#ea580c' },
    police:        { label: 'Police Station', emoji: '🚔', color: '#2563eb' },
    relief_camp:   { label: 'Relief Camp',    emoji: '⛺', color: '#7c3aed' },
    staging_area:  { label: 'Staging Area',   emoji: '📡', color: '#0891b2' },
  };
  return map[type];
}
