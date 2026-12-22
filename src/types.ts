export type RoleMode = 'admin' | 'provider' | 'hoa';

export type AssetCategory = 'monument' | 'meter' | 'entry' | 'common_area' | 'hq';

export type AssetStatus = 'healthy' | 'due' | 'warning' | 'critical' | 'gap';

export interface GeoAsset {
  id: string;
  code: string;
  name: string;
  category: AssetCategory;
  corridor:
    | 'I-30 / FM 551'
    | 'Williamsburg Pkwy'
    | 'Gettysburg Blvd'
    | 'Bassett Hall'
    | 'Charleston'
    | 'Pleasant Hill'
    | 'Phase 2C'
    | 'Phase 3B'
    | 'Phase 3C';
  phase: string;
  lat: number;
  lng: number;
  status: AssetStatus;
  areaSqFt?: number;
  acres?: number;
  meterId?: string;
  lastServiced?: string;
  nextDue?: string;
  notes: string;
  verified: boolean;
}

export interface WaterMeter {
  id: string;
  code: string;
  label: string;
  corridor: string;
  lat: number;
  lng: number;
  previousReading: number;
  currentReading: number;
  cycleStartReading: number;
  cycleGallons: number; // current cycle consumption
  warningThreshold: number; // 80,000 gal
  capLimit: number; // 100,000 gal
  lastReadAt: string;
  lastReadBy: string;
  readCadence: 'weekly_apr_oct' | 'monthly_nov_mar';
  servedAssets: string[];
  notes: string;
}

export type ServiceType =
  | 'mow_edge'
  | 'bed_mulch'
  | 'irrigation_check'
  | 'meter_read'
  | 'monument_service'
  | 'pruning'
  | 'gap_verification'
  | 'repair';

export interface ServiceLog {
  id: string;
  assetId: string;
  assetName: string;
  assetCode: string;
  serviceType: ServiceType;
  serviceClass?: 'Class A' | 'Class B' | 'Class C' | 'Class D Natural' | 'Class D Buffer';
  crewSize?: number;
  providerName: string;
  technician: string;
  licenseNumber: string;
  timestamp: string;
  status: 'completed' | 'warning' | 'issue_flagged' | 'pending_review';
  cycleNumber: number;
  notes: string;
  gpsLat: number;
  gpsLng: number;
  gpsVerifiedDistanceFt?: number;
  gallonsRecorded?: number;
  chemicalProduct?: string;
  chemicalRate?: string;
  photoDataUrl?: string;
}

export interface PhaseRecord {
  id: string;
  name: string;
  lots: number | null;
  acres: number | null;
  platDate: string;
  builderNote: string;
  verification: 'verified' | 'unverified' | 'gap';
  summary: string;
  polygon?: [number, number][];
}

export interface ContractProfile {
  hoaName: string;
  shortName: string;
  address: string;
  cityStateZip: string;
  county: string;
  propertyType: string;
  sosFileNumber: string;
  entityType: string;
  certificateEffectiveDate: string;
  declarationRecordedDate: string;
  originalDeclarant: string;
  currentBuilderDeveloper: string;
  buildOutNote: string;
  commonAreaAcres: number;
  totalCycles: number;
  termStart: string;
  termEnd: string;
  annualEscalatorCapPct: number;
  proposalValidDays: number;
  waterCapPerMeterCycle: number;
  waterWarningThreshold: number;
  weeklyReadWindow: string;
  aggregatorHomeEstimate: string;
  phaseRange: string;
  entryMonumentsCount: number;
}
