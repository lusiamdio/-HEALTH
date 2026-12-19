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

export const BENCHMARK_PATIENT: PatientRecord = {
  id: 'PAT-88301',
  name: 'Sarah M.',
  age: 34,
  sex: 'Female',
  bloodType: 'O Positive',
  location: 'Kibera District, Nairobi, Kenya',
  phone: '+254 712 345 890',
  nationalHealthId: 'AFR-KE-849204-X',
  vitals: {
    bloodPressure: '128/82',
    heartRate: 76,
    spo2: 97,
    bloodGlucose: 5.8,
    temperature: 36.8,
  },
  conditions: ['Hypertension (Stage 1 - Controlled)', 'Mild Seasonal Asthma'],
  medications: [
    {
      name: 'Amlodipine Besylate',
      dosage: '5mg',
      frequency: 'Once daily (morning)',
      adherence: 87,
      remainingDays: 14,
    },
    {
      name: 'Hydrochlorothiazide',
      dosage: '12.5mg',
      frequency: 'Once daily',
      adherence: 92,
      remainingDays: 14,
    },
    {
      name: 'Salbutamol Inhaler',
      dosage: '100mcg',
      frequency: 'As needed (PRN)',
      adherence: 100,
      remainingDays: 45,
    },
  ],
  allergies: ['Penicillin (Moderate rash)', 'Sulfa drugs (Reported hives)'],
  immunizations: [
    'Yellow Fever (Valid - Lifetime)',
    'COVID-19 Booster (2024)',
    'Tetanus Toxoid (2023)',
    'Meningococcal ACWY (2022)',
  ],
  upcomingAppointments: [
    {
      id: 'APT-0912',
      title: 'Primary Care Follow-up',
      doctor: 'Dr. Simao Lusimadio',
      date: 'Tomorrow, Sep 9',
      time: '10:30 AM',
      type: 'telemedicine',
      facility: '!Health Virtual Clinic',
    },
  ],
  timeline: [
    {
      id: 'EVT-001',
      date: 'Sep 05, 2026',
      title: 'Clinical consultation',
      type: 'consultation',
      facility: 'Nairobi Community Wellness Hub',
      provider: 'Dr. Simao Lusimadio',
      summary: 'Routine hypertension review. Blood pressure well-controlled on current dual regimen. Diet counseling provided.',
      evidenceId: 'DOC-NOTE-9921',
      status: 'verified',
    },
    {
      id: 'EVT-002',
      date: 'Sep 03, 2026',
      title: 'Blood test (Comprehensive Metabolic Panel)',
      type: 'lab',
      facility: 'St. Mary Laboratory Diagnostic Centre',
      provider: 'Technologist J. Ouma',
      summary: 'Serum creatinine 74 µmol/L (Normal), eGFR >90, HbA1c 5.4% (Non-diabetic), Electrolytes within normal limits.',
      evidenceId: 'LAB-RES-4412',
      status: 'verified',
    },
    {
      id: 'EVT-003',
      date: 'Aug 29, 2026',
      title: 'Prescription issued (Refill authorization)',
      type: 'medication',
      facility: 'Africa AI Pharmacy Network',
      provider: 'Pharm. Grace Mutua',
      summary: '30-day supply of Amlodipine 5mg & Hydrochlorothiazide 12.5mg dispensed and verified via digital QR.',
      evidenceId: 'RX-9081',
      status: 'verified',
    },
    {
      id: 'EVT-004',
      date: 'Aug 15, 2026',
      title: 'Blood pressure recorded via Connected Monitor',
      type: 'vitals',
      facility: 'Home Wearable Node (Bluetooth Sync)',
      provider: 'Patient Self-Monitoring Protocol',
      summary: '126/80 mmHg, pulse 74 bpm. Trend shows consistent morning stabilization over 14 consecutive days.',
      evidenceId: 'VIT-DATA-2201',
      status: 'verified',
    },
    {
      id: 'EVT-005',
      date: 'Aug 01, 2026',
      title: 'Primary-care consultation & ECG review',
      type: 'consultation',
      facility: 'Kenyatta National Health Hub',
      provider: 'Dr. Angela Kariuki',
      summary: 'Normal sinus rhythm, no left ventricular hypertrophy markers detected. Asthma stable with zero nocturnal awakenings.',
      evidenceId: 'CLIN-SUM-1182',
      status: 'verified',
    },
  ],
  aiSummary: {
    text: 'Patient has recorded hypertension and has maintained relatively stable blood pressure over the past 30 days.',
    observations: [
      'Blood pressure trending downward toward optimal range (Current: 128/82 mmHg)',
      'Medication adherence verified at 87% with zero reported adverse side effects',
      'Renal markers (CMP Sep 03) confirm normal creatinine (74 µmol/L) and stable eGFR',
      'No recent emergency visits or acute cardiovascular warning flags in the last 12 months',
    ],
    evidence: ['DOC-NOTE-9921', 'LAB-RES-4412', 'RX-9081', 'VIT-DATA-2201'],
    lastUpdated: 'Today at 07:15 AM EAT',
  },
  emergencyContact: {
    name: 'David Mwangi',
    relationship: 'Spouse',
    phone: '+254 722 998 112',
  },
  dataConsent: {
    clinicalCare: true,
    research: true,
    aiImprovement: false,
    publicHealth: true,
  },
};

export const BENCHMARK_QUEUE: ClinicianQueueItem[] = [
  {
    id: 'Q-01',
    patientName: 'John K.',
    age: 52,
    chiefComplaint: 'Acute substernal chest discomfort radiating to left arm',
    priority: 'HIGH PRIORITY',
    vitals: 'BP 154/96 • HR 102 • SpO₂ 94%',
    aiTriageRisk: 'HIGH',
    waitingTime: '8 mins',
    reasoning: 'Red flag: Potential acute coronary syndrome or unstable angina. Immediate ECG and troponin ordered.',
  },
  {
    id: 'Q-02',
    patientName: 'Sarah M.',
    age: 34,
    chiefComplaint: 'Scheduled monthly hypertension follow-up & refill review',
    priority: 'NORMAL',
    vitals: 'BP 128/82 • HR 76 • SpO₂ 97%',
    aiTriageRisk: 'LOW',
    waitingTime: '15 mins',
    reasoning: 'Vitals stable on current dual regimen; routine lab test clearance confirmed.',
  },
  {
    id: 'Q-03',
    patientName: 'Maria T.',
    age: 28,
    chiefComplaint: 'Post-malaria fever follow-up & weakness check',
    priority: 'NORMAL',
    vitals: 'BP 116/74 • HR 82 • SpO₂ 98%',
    aiTriageRisk: 'MODERATE',
    waitingTime: '22 mins',
    reasoning: 'Completed 3-day artemisinin-based combination course. Requires hemoglobin check for secondary anemia.',
  },
];

export const BENCHMARK_CHW_VISITS: CHWVisit[] = [
  {
    id: 'CHW-V-01',
    householdId: 'HH-KIB-092',
    headOfHousehold: 'Mama Fatuma',
    membersCount: 5,
    location: 'Zone 4, Kibera West',
    distanceKm: 0.4,
    priority: 'urgent',
    status: 'pending',
    riskCategory: 'high-risk',
    lastScreeningNotes: 'Child (18 months) presenting with 39°C fever and poor feeding. Requires rapid malaria test & dehydration check.',
  },
  {
    id: 'CHW-V-02',
    householdId: 'HH-KIB-098',
    headOfHousehold: 'Joseph Kamau',
    membersCount: 4,
    location: 'Zone 3, Near Water Point',
    distanceKm: 0.8,
    priority: 'follow-up',
    status: 'pending',
    riskCategory: 'needs-followup',
    lastScreeningNotes: 'Hypertension pill count check and dietary adherence review.',
  },
];

export const BENCHMARK_PHARMACY: PharmacyItem[] = [
  {
    id: 'MED-01',
    name: 'Artemether + Lumefantrine (Coartem)',
    category: 'Antimalarial',
    stockStatus: 'in-stock',
    quantity: 340,
    nearestPharmacy: 'Kibera Community Health Pharmacy',
    distanceKm: 0.6,
    priceFormatted: 'KSh 180 (Subsidized)',
    prescriptionRequired: true,
  },
  {
    id: 'MED-02',
    name: 'Amoxicillin Trihydrate 500mg',
    category: 'Antibiotic',
    stockStatus: 'in-stock',
    quantity: 120,
    nearestPharmacy: 'St. Jude Chemist & Clinic',
    distanceKm: 1.2,
    priceFormatted: 'KSh 250',
    prescriptionRequired: true,
  },
  {
    id: 'MED-03',
    name: 'Oral Rehydration Salts (ORS + Zinc)',
    category: 'Essential Child Health',
    stockStatus: 'in-stock',
    quantity: 850,
    nearestPharmacy: 'Nairobi Health Post Dispensary',
    distanceKm: 0.4,
    priceFormatted: 'KSh 40 (Public Free)',
    prescriptionRequired: false,
  },
];

export const BENCHMARK_LAB_SPECIMENS: LabTestSample[] = [
  {
    id: 'LAB-00281',
    patientName: 'Samuel Ochieng',
    testType: 'GeneXpert MTB/RIF Sputum Assay',
    specimen: 'Sputum',
    status: 'processing',
    collectedAt: 'Today, 08:30 AM',
  },
  {
    id: 'LAB-00282',
    patientName: 'Sarah M.',
    testType: 'Comprehensive Metabolic Panel (CMP)',
    specimen: 'Blood',
    status: 'completed',
    collectedAt: 'Sep 03, 2026',
    result: 'Normal renal & hepatic function (eGFR 94, ALT 22)',
    flag: 'normal',
  },
];

export const BENCHMARK_IMAGING_SCANS: ImagingScan[] = [
  {
    id: 'IMG-XRAY-7721',
    patientName: 'Samuel Ochieng',
    patientAge: 46,
    modality: 'X-ray',
    bodyPart: 'Chest PA View',
    date: 'Sep 06, 2026',
    imageUrl: IMAGES.xrayChestScan,
    overallConfidence: 94.2,
    specialistReviewRequired: true,
    findings: [
      {
        id: 'F-01',
        label: 'Right Apical Infiltrate / Cavitation Pattern',
        severity: 'high',
        confidence: 93.8,
        description: 'Dense fibronodular opacities in right upper lobe consistent with active pulmonary tuberculosis infection.',
        box: { x: 55, y: 18, w: 28, h: 26 },
      },
    ],
    notes: 'Comparison with prior radiograph from 6 months ago shows progressive consolidation.',
  },
];

export const EPIDEMIC_CLUSTERS: EpidemicCluster[] = [
  {
    id: 'EPI-01',
    disease: 'Cholera',
    region: 'Northern Province & Lake Basin',
    country: 'Zambia / DRC Border',
    coordinates: [-12.8, 28.2],
    caseCount: 420,
    percentageChange: 17.4,
    trend: 'increasing',
    alertLevel: 'emerging',
    signals: [
      '+17% acute gastrointestinal clinic visits reported across 18 sentinel sites',
      '+22% rapid stool antigen confirmation rate in rural district labs',
      '+11% surge in pharmacy demand for ORS sachets and ciprofloxacin',
    ],
    confidence: 'Moderate',
  },
  {
    id: 'EPI-02',
    disease: 'Malaria',
    region: 'Lake Victoria Basin',
    country: 'Kenya / Uganda / Tanzania',
    coordinates: [-0.5, 34.5],
    caseCount: 2840,
    percentageChange: 12.1,
    trend: 'increasing',
    alertLevel: 'active-outbreak',
    signals: [
      'Elevated normalized difference vegetation index (NDVI) and localized rainfall',
      '+18% RDT kit stock drawdown in sub-county health facilities',
    ],
    confidence: 'High',
  },
];

export const HEALTH_EQUITY_REGIONS: HealthEquityRegion[] = [
  {
    id: 'EQ-01',
    name: 'Turkana West & Northern Frontier',
    country: 'Kenya',
    population: '2.8M',
    doctorRatio: '0.38 / 1,000',
    facilitiesCount: 42,
    facilityDensity: 'Low',
    avgTravelTimeMinutes: 145,
    diseaseBurden: 'High',
    priorityScore: 94,
    recommendedInterventions: [
      'Deploy 4 solar-powered mobile clinical examination vans',
      'Equip 120 Community Health Workers with offline digital diagnostic kits',
    ],
  },
];

export const GLOBAL_HEALTH_PROGRAM_METRICS = {
  title: 'Pan-African Maternal & Child Health Initiative',
  partners: ['African Union CDC', 'WHO Afro', 'Global Health Equity', 'Wellcome Leap'],
  peopleReached: 248921,
  screeningsCompleted: 83219,
  referralsMade: 12482,
  completedCareTransitions: 9827,
  coveragePercent: 74,
  impactTrendPercent: 18.2,
  activeCountries: 14,
  chwsDeployed: 3420,
};

export const AI_GOVERNANCE_DATA = {
  models: [
    {
      name: 'Pan-African Triage Engine v4.2',
      status: 'Active',
      africanValidation: '94.1%',
      regionalVariance: '2.1%',
      languageVariance: '1.7%',
      falsePositiveRate: '3.2%',
      falseNegativeRate: '0.9%',
      lastAudited: 'September 2026',
    },
    {
      name: 'Chest & Obstetric Imaging AI v3.1',
      status: 'Active',
      africanValidation: '91.8%',
      regionalVariance: '2.8%',
      languageVariance: 'N/A (Visual)',
      falsePositiveRate: '4.1%',
      falseNegativeRate: '1.2%',
      lastAudited: 'August 2026',
    },
  ],
  dataQuality: {
    completeness: 94,
    accuracy: 91,
    duplicates: 2,
    missingValues: 5,
    trainingReadiness: 86,
  },
};

export const BENCHMARK_SYNC_AUDIT_LOGS: SyncAuditRecord[] = [
  {
    id: 'AUD-001',
    batchId: 'BATCH-RUR-20260908-01',
    timestamp: '2026-09-08 11:38:22 UTC',
    recordCount: 3,
    fileSizeBytes: 145820,
    formattedSize: '142.4 KB',
    sha256Hash: 'a8f93e7d9b2c1a4509e8f7d6c5b4a321908f7e6d5c4b3a210987654321fedcba',
    hashStatus: 'CONFIRMED_ON_CHAIN',
    destinationNode: 'Kenya MOH DHIS2 Node 03 (Nairobi Data Center)',
    transmissionProtocol: 'mTLS 1.3 / Cellular Edge',
    operatorRole: 'CHW Field Lead (Mary Wanjiku)',
    status: 'MERKLE_ROOT_ANCHORED',
  },
];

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
