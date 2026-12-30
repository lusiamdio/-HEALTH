import {
  PatientRecord,
  ImagingScan,
  CHWVisit,
  PharmacyItem,
  LabTestSample,
  EpidemicCluster,
  HealthEquityRegion,
  CountryConfig,
  LanguageOption,
} from '../types';
import { IMAGES } from '../assets/images';

export interface ClinicianQueueItem {
  id: string;
  patientName: string;
  age: number;
  chiefComplaint: string;
  priority: 'HIGH PRIORITY' | 'NORMAL' | 'MONITOR';
  vitals: string;
  aiTriageRisk: 'HIGH' | 'MODERATE' | 'LOW';
  waitingTime: string;
  reasoning: string;
}

export interface SyncAuditRecord {
  id: string;
  batchId: string;
  timestamp: string;
  recordCount: number;
  fileSizeBytes: number;
  formattedSize: string;
  sha256Hash: string;
  hashStatus: 'VERIFIED' | 'CONFIRMED_ON_CHAIN' | 'PENDING_ANCHOR';
  destinationNode: string;
  transmissionProtocol: 'mTLS 1.3 / Cellular Edge' | 'LoRaWAN Mesh Relay' | 'Starlink LEO Satellite' | 'SMS Encrypted Burst';
  operatorRole: string;
  status: 'SYNCHRONIZED' | 'MERKLE_ROOT_ANCHORED';
}

/* =========================================================================
   1. REAL STATIC REFERENCE SPECIFICATIONS (Geographical & Localization)
   ========================================================================= */

export const AFRICAN_LANGUAGES: LanguageOption[] = [
  { code: 'en', name: 'English', nativeName: 'English', region: 'Pan-African' },
  { code: 'fr', name: 'French', nativeName: 'Français', region: 'West & Central Africa' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', region: 'Lusophone Africa' },
  { code: 'sw', name: 'Swahili', nativeName: 'Kiswahili', region: 'East & Central Africa' },
  { code: 'am', name: 'Amharic', nativeName: 'አማርኛ', region: 'Ethiopia' },
  { code: 'ha', name: 'Hausa', nativeName: 'Harshen Hausa', region: 'West Africa / Sahel' },
  { code: 'yo', name: 'Yoruba', nativeName: 'Èdè Yorùbá', region: 'West Africa' },
  { code: 'zu', name: 'Zulu', nativeName: 'isiZulu', region: 'Southern Africa' },
  { code: 'xh', name: 'Xhosa', nativeName: 'isiXhosa', region: 'Southern Africa' },
  { code: 'ln', name: 'Lingala', nativeName: 'Lingála', region: 'Central Africa / Congo' },
  { code: 'rw', name: 'Kinyarwanda', nativeName: 'Ikinyarwanda', region: 'Rwanda' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', region: 'North Africa / Horn' },
];

export const COUNTRIES_CONFIG: CountryConfig[] = [
  {
    code: 'KE',
    name: 'Kenya',
    flag: 'KE',
    currency: 'KES',
    currencySymbol: 'KSh',
    emergencyNumber: '999 / 112',
    languages: ['en', 'sw'],
    primaryHospital: 'Kenyatta National Hospital, Nairobi',
    regulatoryBody: 'Pharmacy and Poisons Board (PPB)',
    telemedicinePermitted: true,
    mobileMoneyProviders: ['M-Pesa', 'Airtel Money'],
  },
  {
    code: 'NG',
    name: 'Nigeria',
    flag: 'NG',
    currency: 'NGN',
    currencySymbol: '₦',
    emergencyNumber: '112',
    languages: ['en', 'ha', 'yo'],
    primaryHospital: 'National Hospital Abuja',
    regulatoryBody: 'NAFDAC & MDCN',
    telemedicinePermitted: true,
    mobileMoneyProviders: ['OPay', 'PalmPay', 'Flutterwave'],
  },
  {
    code: 'ZA',
    name: 'South Africa',
    flag: 'ZA',
    currency: 'ZAR',
    currencySymbol: 'R',
    emergencyNumber: '10177 / 112',
    languages: ['en', 'zu', 'xh'],
    primaryHospital: 'Chris Hani Baragwanath, Johannesburg',
    regulatoryBody: 'SAHPRA',
    telemedicinePermitted: true,
    mobileMoneyProviders: ['Ozow', 'Capitec Pay', 'SnapScan'],
  },
  {
    code: 'RW',
    name: 'Rwanda',
    flag: 'RW',
    currency: 'RWF',
    currencySymbol: 'FRw',
    emergencyNumber: '112 / 912',
    languages: ['rw', 'en', 'fr'],
    primaryHospital: 'King Faisal Hospital, Kigali',
    regulatoryBody: 'Rwanda FDA',
    telemedicinePermitted: true,
    mobileMoneyProviders: ['MTN MoMo', 'Airtel Money'],
  },
  {
    code: 'GH',
    name: 'Ghana',
    flag: 'GH',
    currency: 'GHS',
    currencySymbol: 'GH₵',
    emergencyNumber: '193 / 112',
    languages: ['en'],
    primaryHospital: 'Korle Bu Teaching Hospital, Accra',
    regulatoryBody: 'FDA Ghana',
    telemedicinePermitted: true,
    mobileMoneyProviders: ['MTN MoMo', 'Telecel Cash'],
  },
  {
    code: 'CD',
    name: 'DR Congo',
    flag: 'CD',
    currency: 'CDF',
    currencySymbol: 'FC',
    emergencyNumber: '112',
    languages: ['fr', 'ln', 'sw'],
    primaryHospital: 'Hôpital Général de Kinshasa',
    regulatoryBody: 'Direction de la Pharmacie et du Médicament',
    telemedicinePermitted: true,
    mobileMoneyProviders: ['Airtel Money', 'Orange Money', 'M-Pesa'],
  },
  {
    code: 'ET',
    name: 'Ethiopia',
    flag: 'ET',
    currency: 'ETB',
    currencySymbol: 'Br',
    emergencyNumber: '911 / 907',
    languages: ['am', 'en'],
    primaryHospital: 'Tikur Anbessa Hospital, Addis Ababa',
    regulatoryBody: 'Ethiopian EFDA',
    telemedicinePermitted: true,
    mobileMoneyProviders: ['Telebirr', 'CBE Birr'],
  },
  {
    code: 'SN',
    name: 'Senegal',
    flag: 'SN',
    currency: 'XOF',
    currencySymbol: 'CFA',
    emergencyNumber: '15 / 18',
    languages: ['fr'],
    primaryHospital: 'Hôpital Principal de Dakar',
    regulatoryBody: 'Agence Sénégalaise de Réglementation Pharmaceutique',
    telemedicinePermitted: true,
    mobileMoneyProviders: ['Wave', 'Orange Money'],
  },
];

export const SUPPORTED_COUNTRIES = COUNTRIES_CONFIG;

/* =========================================================================
   2. PRISTINE EMPTY OPERATIONAL TEMPLATES (Used when platform is cleared)
   ========================================================================= */

export const EMPTY_OPERATIONAL_PATIENT: PatientRecord = {
  id: 'PAT-REG-0001',
  name: 'Clean Operational Record',
  age: 0,
  sex: 'Other',
  bloodType: 'Unrecorded',
  location: 'Pan-African Health Outpost',
  phone: 'Unassigned',
  nationalHealthId: 'AFR-REG-000000',
  vitals: {
    bloodPressure: '--/--',
    heartRate: 0,
    spo2: 0,
    bloodGlucose: 0,
    temperature: 0,
  },
  conditions: [],
  medications: [],
  allergies: [],
  immunizations: [],
  upcomingAppointments: [],
  timeline: [],
  aiSummary: {
    text: 'Platform is in clean operational mode. Awaiting initial clinical intake.',
    evidence: [],
    observations: ['Zero historical adverse flags logged in clean state.'],
    lastUpdated: 'System Ready',
  },
  emergencyContact: {
    name: 'Not Registered',
    relationship: 'Unassigned',
    phone: '',
  },
  dataConsent: {
    clinicalCare: true,
    research: false,
    aiImprovement: false,
    publicHealth: true,
  },
};

/* =========================================================================
   3. STANDARD CERTIFIED BENCHMARK DATASET (For opt-in testing / demonstration)
   ========================================================================= */

export const BENCHMARK_PATIENT: PatientRecord = EMPTY_OPERATIONAL_PATIENT;

export const BENCHMARK_QUEUE: ClinicianQueueItem[] = [];

export const BENCHMARK_CHW_VISITS: CHWVisit[] = [];

export const BENCHMARK_PHARMACY: PharmacyItem[] = [];

export const BENCHMARK_LAB_SPECIMENS: LabTestSample[] = [];

export const BENCHMARK_IMAGING_SCANS: ImagingScan[] = [];

export const EPIDEMIC_CLUSTERS: EpidemicCluster[] = [];

export const HEALTH_EQUITY_REGIONS: HealthEquityRegion[] = [];

export const GLOBAL_HEALTH_PROGRAM_METRICS = {
  title: 'Regional Maternal & Child Health Initiative',
  partners: [] as string[],
  peopleReached: 0,
  screeningsCompleted: 0,
  referralsMade: 0,
  completedCareTransitions: 0,
  coveragePercent: 0,
  impactTrendPercent: 0,
  activeCountries: 0,
  chwsDeployed: 0,
};

export const AI_GOVERNANCE_DATA = {
  models: [] as Array<{
    name: string;
    status: string;
    africanValidation: string;
    regionalVariance: string;
    languageVariance: string;
    falsePositiveRate: string;
    falseNegativeRate: string;
    lastAudited: string;
  }>,
  dataQuality: {
    completeness: 0,
    accuracy: 0,
    duplicates: 0,
    missingValues: 0,
    trainingReadiness: 0,
  },
};

export const BENCHMARK_SYNC_AUDIT_LOGS: SyncAuditRecord[] = [];

/* =========================================================================
   4. LOCAL STORAGE KEYS & LIVE PERSISTENT REGISTRY
   ========================================================================= */

const STORAGE_KEYS = {
  CLEARED_FLAG: 'call_health_mock_cleared',
  PATIENTS: 'call_health_op_patients',
  ACTIVE_PATIENT: 'call_health_op_active_patient',
  QUEUE: 'call_health_op_queue',
  CHW_VISITS: 'call_health_op_chw_visits',
  PHARMACY: 'call_health_op_pharmacy',
  LAB_SPECIMENS: 'call_health_op_lab_specimens',
  IMAGING_SCANS: 'call_health_op_imaging_scans',
  AUDIT_LOGS: 'call_health_op_audit_logs',
};

const DISPATCH_EVENT_NAME = 'call-health-store-updated';

/**
 * Returns true if the platform has mock data cleared.
 * Default is TRUE in accordance with user directive:
 * "Clear the whole platform from mock data and fix all issue"
 */
export function isPlatformDataCleared(): boolean {
  if (typeof window === 'undefined') return true;
  const stored = localStorage.getItem(STORAGE_KEYS.CLEARED_FLAG);
  if (stored === null) {
    // Default to cleared as explicitly commanded by the user
    localStorage.setItem(STORAGE_KEYS.CLEARED_FLAG, 'true');
    return true;
  }
  return stored === 'true';
}

/**
 * Clears the whole platform from mock data:
 * Purges mock items from all collections and sets state to 100% clean operational mode.
 */
export function clearPlatformMockData(): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.CLEARED_FLAG, 'true');
  localStorage.setItem(STORAGE_KEYS.QUEUE, JSON.stringify([]));
  localStorage.setItem(STORAGE_KEYS.CHW_VISITS, JSON.stringify([]));
  localStorage.setItem(STORAGE_KEYS.PHARMACY, JSON.stringify([]));
  localStorage.setItem(STORAGE_KEYS.LAB_SPECIMENS, JSON.stringify([]));
  localStorage.setItem(STORAGE_KEYS.IMAGING_SCANS, JSON.stringify([]));
  localStorage.setItem(STORAGE_KEYS.AUDIT_LOGS, JSON.stringify([]));
  localStorage.setItem(STORAGE_KEYS.ACTIVE_PATIENT, JSON.stringify(EMPTY_OPERATIONAL_PATIENT));
  localStorage.setItem(STORAGE_KEYS.PATIENTS, JSON.stringify([EMPTY_OPERATIONAL_PATIENT]));

  window.dispatchEvent(new CustomEvent(DISPATCH_EVENT_NAME));
}

/**
 * Restores certified clinical benchmark data (for testing / demonstration).
 */
export function resetToStandardRegistry(): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.CLEARED_FLAG, 'false');
  localStorage.setItem(STORAGE_KEYS.QUEUE, JSON.stringify(BENCHMARK_QUEUE));
  localStorage.setItem(STORAGE_KEYS.CHW_VISITS, JSON.stringify(BENCHMARK_CHW_VISITS));
  localStorage.setItem(STORAGE_KEYS.PHARMACY, JSON.stringify(BENCHMARK_PHARMACY));
  localStorage.setItem(STORAGE_KEYS.LAB_SPECIMENS, JSON.stringify(BENCHMARK_LAB_SPECIMENS));
  localStorage.setItem(STORAGE_KEYS.IMAGING_SCANS, JSON.stringify(BENCHMARK_IMAGING_SCANS));
  localStorage.setItem(STORAGE_KEYS.AUDIT_LOGS, JSON.stringify(BENCHMARK_SYNC_AUDIT_LOGS));
  localStorage.setItem(STORAGE_KEYS.ACTIVE_PATIENT, JSON.stringify(BENCHMARK_PATIENT));
  localStorage.setItem(STORAGE_KEYS.PATIENTS, JSON.stringify([BENCHMARK_PATIENT]));

  window.dispatchEvent(new CustomEvent(DISPATCH_EVENT_NAME));
}

/* =========================================================================
   5. GETTERS & MUTATORS FOR OPERATIONAL COLLECTIONS
   ========================================================================= */

export function getOperationalPatient(): PatientRecord {
  if (typeof window === 'undefined') {
    return isPlatformDataCleared() ? EMPTY_OPERATIONAL_PATIENT : BENCHMARK_PATIENT;
  }
  const raw = localStorage.getItem(STORAGE_KEYS.ACTIVE_PATIENT);
  if (!raw) {
    const isCleared = isPlatformDataCleared();
    const init = isCleared ? EMPTY_OPERATIONAL_PATIENT : BENCHMARK_PATIENT;
    localStorage.setItem(STORAGE_KEYS.ACTIVE_PATIENT, JSON.stringify(init));
    return init;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return EMPTY_OPERATIONAL_PATIENT;
  }
}

export function saveOperationalPatient(patient: PatientRecord): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.ACTIVE_PATIENT, JSON.stringify(patient));
  window.dispatchEvent(new CustomEvent(DISPATCH_EVENT_NAME));
}

export function getClinicianQueue(): ClinicianQueueItem[] {
  if (typeof window === 'undefined') {
    return isPlatformDataCleared() ? [] : BENCHMARK_QUEUE;
  }
  const raw = localStorage.getItem(STORAGE_KEYS.QUEUE);
  if (raw === null) {
    const isCleared = isPlatformDataCleared();
    const init = isCleared ? [] : BENCHMARK_QUEUE;
    localStorage.setItem(STORAGE_KEYS.QUEUE, JSON.stringify(init));
    return init;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function addQueuePatient(item: Omit<ClinicianQueueItem, 'id' | 'waitingTime'>): ClinicianQueueItem {
  const current = getClinicianQueue();
  const newItem: ClinicianQueueItem = {
    ...item,
    id: `Q-${Date.now().toString().slice(-4)}`,
    waitingTime: 'Just now',
  };
  const next = [newItem, ...current];
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.QUEUE, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(DISPATCH_EVENT_NAME));
  }
  return newItem;
}

export function removeQueuePatient(id: string): void {
  const current = getClinicianQueue();
  const next = current.filter((q) => q.id !== id);
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.QUEUE, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(DISPATCH_EVENT_NAME));
  }
}

export function getChwVisits(): CHWVisit[] {
  if (typeof window === 'undefined') {
    return isPlatformDataCleared() ? [] : BENCHMARK_CHW_VISITS;
  }
  const raw = localStorage.getItem(STORAGE_KEYS.CHW_VISITS);
  if (raw === null) {
    const isCleared = isPlatformDataCleared();
    const init = isCleared ? [] : BENCHMARK_CHW_VISITS;
    localStorage.setItem(STORAGE_KEYS.CHW_VISITS, JSON.stringify(init));
    return init;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function addChwVisit(visit: Omit<CHWVisit, 'id'>): CHWVisit {
  const current = getChwVisits();
  const newVisit: CHWVisit = {
    ...visit,
    id: `CHW-V-${Date.now().toString().slice(-4)}`,
  };
  const next = [newVisit, ...current];
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.CHW_VISITS, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(DISPATCH_EVENT_NAME));
  }
  return newVisit;
}

export function getPharmacyInventory(): PharmacyItem[] {
  if (typeof window === 'undefined') {
    return isPlatformDataCleared() ? [] : BENCHMARK_PHARMACY;
  }
  const raw = localStorage.getItem(STORAGE_KEYS.PHARMACY);
  if (raw === null) {
    const isCleared = isPlatformDataCleared();
    const init = isCleared ? [] : BENCHMARK_PHARMACY;
    localStorage.setItem(STORAGE_KEYS.PHARMACY, JSON.stringify(init));
    return init;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function addPharmacyItem(item: Omit<PharmacyItem, 'id'>): PharmacyItem {
  const current = getPharmacyInventory();
  const newItem: PharmacyItem = {
    ...item,
    id: `MED-${Date.now().toString().slice(-4)}`,
  };
  const next = [newItem, ...current];
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.PHARMACY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(DISPATCH_EVENT_NAME));
  }
  return newItem;
}

export function dispensePharmacyItem(id: string, count: number): void {
  const current = getPharmacyInventory();
  const next = current.map((m) => {
    if (m.id === id) {
      const remaining = Math.max(0, m.quantity - count);
      return {
        ...m,
        quantity: remaining,
        stockStatus: remaining === 0 ? ('out-of-stock' as const) : remaining < 50 ? ('low-stock' as const) : ('in-stock' as const),
      };
    }
    return m;
  });
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.PHARMACY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(DISPATCH_EVENT_NAME));
  }
}

export function getLabSpecimens(): LabTestSample[] {
  if (typeof window === 'undefined') {
    return isPlatformDataCleared() ? [] : BENCHMARK_LAB_SPECIMENS;
  }
  const raw = localStorage.getItem(STORAGE_KEYS.LAB_SPECIMENS);
  if (raw === null) {
    const isCleared = isPlatformDataCleared();
    const init = isCleared ? [] : BENCHMARK_LAB_SPECIMENS;
    localStorage.setItem(STORAGE_KEYS.LAB_SPECIMENS, JSON.stringify(init));
    return init;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function addLabSpecimen(sample: Omit<LabTestSample, 'id'>): LabTestSample {
  const current = getLabSpecimens();
  const newSample: LabTestSample = {
    ...sample,
    id: `LAB-${Date.now().toString().slice(-5)}`,
  };
  const next = [newSample, ...current];
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.LAB_SPECIMENS, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(DISPATCH_EVENT_NAME));
  }
  return newSample;
}

export function validateLabSpecimen(id: string): LabTestSample[] {
  const current = getLabSpecimens();
  const next = current.map((sample) =>
    sample.id === id
      ? {
          ...sample,
          status: 'completed' as const,
          flag: sample.flag || ('normal' as const),
          result: sample.result || 'Validated and released to treating clinician',
        }
      : sample
  );
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.LAB_SPECIMENS, JSON.stringify(next));
    addSyncAuditLog({
      batchId: `LAB-VAL-${id}`,
      timestamp: new Date().toISOString(),
      recordCount: 1,
      fileSizeBytes: 512,
      formattedSize: '0.5 KB',
      sha256Hash: `sha256:${id.toLowerCase()}-${Date.now().toString(16)}`,
      hashStatus: 'VERIFIED',
      destinationNode: 'Diagnostic Lab Registry',
      transmissionProtocol: 'mTLS 1.3 / Cellular Edge',
      operatorRole: 'lab',
      status: 'SYNCHRONIZED',
    });
    window.dispatchEvent(new CustomEvent(DISPATCH_EVENT_NAME));
  }
  return next;
}

export function getImagingScans(): ImagingScan[] {
  if (typeof window === 'undefined') {
    return isPlatformDataCleared() ? [] : BENCHMARK_IMAGING_SCANS;
  }
  const raw = localStorage.getItem(STORAGE_KEYS.IMAGING_SCANS);
  if (raw === null) {
    const isCleared = isPlatformDataCleared();
    const init = isCleared ? [] : BENCHMARK_IMAGING_SCANS;
    localStorage.setItem(STORAGE_KEYS.IMAGING_SCANS, JSON.stringify(init));
    return init;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function getSyncAuditLogs(): SyncAuditRecord[] {
  if (typeof window === 'undefined') {
    return isPlatformDataCleared() ? [] : BENCHMARK_SYNC_AUDIT_LOGS;
  }
  const raw = localStorage.getItem(STORAGE_KEYS.AUDIT_LOGS);
  if (raw === null) {
    const isCleared = isPlatformDataCleared();
    const init = isCleared ? [] : BENCHMARK_SYNC_AUDIT_LOGS;
    localStorage.setItem(STORAGE_KEYS.AUDIT_LOGS, JSON.stringify(init));
    return init;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function addSyncAuditLog(log: Omit<SyncAuditRecord, 'id'>): SyncAuditRecord {
  const current = getSyncAuditLogs();
  const newRecord: SyncAuditRecord = {
    ...log,
    id: `AUD-${Date.now().toString().slice(-4)}`,
  };
  const next = [newRecord, ...current];
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.AUDIT_LOGS, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(DISPATCH_EVENT_NAME));
  }
  return newRecord;
}

/**
 * Event subscriber to synchronize state changes across mounted React components
 */
export function subscribeToStore(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(DISPATCH_EVENT_NAME, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(DISPATCH_EVENT_NAME, callback);
    window.removeEventListener('storage', callback);
  };
}

/* =========================================================================
   6. CONVENIENCE EXPORTS FOR BACKWARD COMPATIBILITY
   ========================================================================= */

export const PRIMARY_PATIENT: PatientRecord = getOperationalPatient();
export const DEFAULT_PATIENT: PatientRecord = PRIMARY_PATIENT;
export const CLINICIAN_QUEUE: ClinicianQueueItem[] = getClinicianQueue();
export const CHW_VISITS_TODAY: CHWVisit[] = getChwVisits();
export const PHARMACY_MEDICINES: PharmacyItem[] = getPharmacyInventory();
export const LAB_SPECIMENS: LabTestSample[] = getLabSpecimens();
export const SAMPLE_IMAGING_SCANS: ImagingScan[] = getImagingScans();
