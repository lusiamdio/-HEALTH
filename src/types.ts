export type UserRole =
  | 'patient'
  | 'chw'
  | 'doctor'
  | 'pharmacist'
  | 'lab'
  | 'government'
  | 'researcher'
  | 'admin';

export type ConnectivityMode = 'online' | 'low-bandwidth' | 'offline';
export type ConnectivityStatus = ConnectivityMode;

export type AfricanLanguage =
  | 'en'
  | 'fr'
  | 'pt'
  | 'sw' // Swahili
  | 'am' // Amharic
  | 'ha' // Hausa
  | 'yo' // Yoruba
  | 'zu' // Zulu
  | 'xh' // Xhosa
  | 'ln' // Lingala
  | 'rw' // Kinyarwanda
  | 'ar'; // Arabic

export interface LanguageOption {
  code: AfricanLanguage;
  name: string;
  nativeName: string;
  region: string;
}

export interface CountryConfig {
  code: string;
  name: string;
  flag: string;
  currency: string;
  currencySymbol: string;
  emergencyNumber: string;
  languages: string[];
  primaryHospital: string;
  regulatoryBody: string;
  telemedicinePermitted: boolean;
  mobileMoneyProviders: string[];
}

export interface VitalSign {
  name: string;
  value: string;
  unit: string;
  status: 'stable' | 'attention' | 'critical';
  trend?: 'up' | 'down' | 'stable';
  lastRecorded: string;
}

export interface HealthTimelineEvent {
  id: string;
  date: string;
  title: string;
  type: 'consultation' | 'lab' | 'medication' | 'vitals' | 'imaging' | 'referral';
  facility: string;
  provider: string;
  summary: string;
  evidenceId?: string;
  status: 'verified' | 'pending' | 'draft';
}

export interface GeoCoordinateMetadata {
  latitude: number;
  longitude: number;
  accuracyMeters: number;
  altitudeMeters?: number;
  capturedAt: string;
  source: 'device-gps' | 'regional-satellite' | 'mesh-node';
  zoneName?: string;
}

export interface PatientRecord {
  id: string;
  name: string;
  age: number;
  sex: 'Female' | 'Male' | 'Other';
  bloodType: string;
  location: string;
  coordinates?: GeoCoordinateMetadata;
  phone: string;
  nationalHealthId: string;
  vitals: {
    bloodPressure: string;
    heartRate: number;
    spo2: number;
    bloodGlucose: number;
    temperature: number;
  };
  conditions: string[];
  medications: Array<{
    name: string;
    dosage: string;
    frequency: string;
    adherence: number;
    remainingDays: number;
  }>;
  allergies: string[];
  immunizations: string[];
  upcomingAppointments: Array<{
    id: string;
    title: string;
    doctor: string;
    date: string;
    time: string;
    type: 'in-person' | 'telemedicine';
    facility: string;
  }>;
  timeline: HealthTimelineEvent[];
  aiSummary: {
    text: string;
    evidence: string[];
    observations: string[];
    lastUpdated: string;
  };
  emergencyContact: {
    name: string;
    relationship: string;
    phone: string;
  };
  dataConsent: {
    clinicalCare: boolean;
    research: boolean;
    aiImprovement: boolean;
    publicHealth: boolean;
  };
}

export interface TriageQuestion {
  id: string;
  question: string;
  type: 'text' | 'yesno' | 'choice' | 'scale';
  options?: string[];
  field: string;
}

export interface TriageResult {
  risk: 'LOW' | 'MODERATE' | 'HIGH';
  headline: string;
  clinicalRationale: string;
  recommendedAction: string;
  actionType: 'SELF_CARE' | 'CLINIC' | 'EMERGENCY';
  questionsToConsider: string[];
  disclaimer: string;
}

export interface ImagingScan {
  id: string;
  patientName: string;
  patientAge: number;
  modality: 'X-ray' | 'CT' | 'Ultrasound' | 'Mammography';
  bodyPart: string;
  date: string;
  imageUrl: string;
  findings: Array<{
    id: string;
    label: string;
    severity: 'high' | 'moderate' | 'low';
    confidence: number;
    description: string;
    box?: { x: number; y: number; w: number; h: number };
  }>;
  overallConfidence: number;
  specialistReviewRequired: boolean;
  notes: string;
}

export interface CHWVisit {
  id: string;
  householdId: string;
  headOfHousehold: string;
  membersCount: number;
  location: string;
  coordinates?: GeoCoordinateMetadata;
  distanceKm: number;
  priority: 'routine' | 'follow-up' | 'urgent' | 'referral';
  status: 'pending' | 'completed' | 'synced';
  lastScreeningNotes?: string;
  riskCategory: 'stable' | 'needs-followup' | 'high-risk' | 'referral-required' | 'emergency';
}

export interface PharmacyItem {
  id: string;
  name: string;
  category: string;
  stockStatus: 'in-stock' | 'low-stock' | 'out-of-stock';
  quantity: number;
  nearestPharmacy: string;
  distanceKm: number;
  priceFormatted: string;
  prescriptionRequired: boolean;
}

export interface LabTestSample {
  id: string;
  patientName: string;
  testType: string;
  specimen: 'Blood' | 'Urine' | 'Sputum' | 'Stool' | 'Swab';
  status: 'pending' | 'processing' | 'completed' | 'critical';
  collectedAt: string;
  result?: string;
  flag?: 'normal' | 'abnormal' | 'critical';
}

export interface EpidemicCluster {
  id: string;
  disease: 'Malaria' | 'Cholera' | 'Tuberculosis' | 'Acute Respiratory Infection' | 'Mpox';
  region: string;
  country: string;
  coordinates: [number, number]; // lat, lng on African map
  caseCount: number;
  percentageChange: number;
  trend: 'increasing' | 'stable' | 'decreasing';
  alertLevel: 'normal' | 'monitoring' | 'emerging' | 'active-outbreak';
  signals: string[];
  confidence: 'High' | 'Moderate' | 'Emerging';
}

export interface HealthEquityRegion {
  id: string;
  name: string;
  country: string;
  population: string;
  doctorRatio: string;
  facilitiesCount: number;
  facilityDensity: 'Low' | 'Moderate' | 'Adequate';
  avgTravelTimeMinutes: number;
  diseaseBurden: 'High' | 'Moderate' | 'Low';
  priorityScore: number;
  recommendedInterventions: string[];
}

export interface MedicineStockDetail {
  id: string;
  name: string;
  category: 'Antimalarial' | 'Antibiotic' | 'Maternal Health' | 'Chronic Care' | 'Pediatric' | 'Vaccine' | 'HIV ARV';
  stockUnits: number;
  bufferThresholdUnits: number;
  daysOfStockRemaining: number;
  dailyConsumptionUnits: number;
  status: 'optimal' | 'adequate' | 'warning' | 'critical';
  coldChainRequired?: boolean;
}

export interface RegionalSupplyHub {
  id: string;
  name: string;
  region: string;
  country: string;
  hubType: 'Central Medical Store' | 'Provincial Depot' | 'Zonal Health Warehouse' | 'Frontier Care Store';
  coordinates: [number, number]; // [lat, lng]
  mapX: number; // percentage (0 - 100) for interactive continent map
  mapY: number; // percentage (0 - 100) for interactive continent map
  overallHealthScore: number; // 0 - 100
  overallStatus: 'optimal' | 'adequate' | 'warning' | 'critical-stockout';
  averageDaysOfStock: number;
  facilitiesSupplied: number;
  populationServed: string;
  lastDeliveryReceived: string;
  leadTimeDays: number;
  medicines: MedicineStockDetail[];
  droneDeliveryActive?: boolean;
  activeDispatchesCount: number;
}

export interface SyncProgressState {
  isSyncing: boolean;
  progress: number; // 0 to 100
  stageText: string;
  currentRecordIndex: number;
  totalRecords: number;
  justCompleted?: boolean;
}

// Chain of Custody for Laboratory Specimens
export type CustodyStageId = 'collection' | 'transit' | 'reception' | 'analysis' | 'verified';

export interface CustodyHandoffLog {
  timestamp: string;
  stage: CustodyStageId;
  stageName: string;
  custodian: string;
  role: string;
  facility: string;
  temperatureC: number;
  temperatureStatus: 'optimal' | 'warning' | 'breached';
  tamperSealStatus: 'intact' | 'broken' | 'inspected';
  notes?: string;
  signatureHash: string;
}

export interface SpecimenCustodyRecord {
  id: string;
  patientName: string;
  patientId: string;
  patientAge?: number;
  testType: string;
  specimenType: 'Blood' | 'Sputum' | 'Urine' | 'Stool' | 'Swab' | 'Biopsy' | 'CSF';
  priority: 'stat' | 'urgent' | 'routine';
  collectionPoint: string;
  currentStage: CustodyStageId;
  tamperSealId: string;
  currentTemperatureC: number;
  tempRequiredRange: string;
  coldChainCompliant: boolean;
  collectedAt: string;
  currentCustodian: string;
  currentLocation: string;
  result?: string;
  flag?: 'normal' | 'abnormal' | 'critical';
  history: CustodyHandoffLog[];
}

// Historical Medication Usage & Seasonal Demand Forecasting
export interface MedicationUsageMonthPoint {
  month: string;
  displayMonth: string;
  actualUsage: number | null;
  forecastDemand: number;
  safetyBuffer: number;
  upperBand: number;
  lowerBand: number;
  rainfallMm: number;
  diseaseIndex: number;
  isProjected: boolean;
  seasonalPattern: string;
}

export interface SeasonalMedicineProfile {
  id: string;
  name: string;
  category: string;
  unit: string;
  currentStock: number;
  monthlyBurnAvg: number;
  leadTimeWeeks: number;
  safetyBufferUnits: number;
  seasonalPeakDescription: string;
  primaryRiskDisease: string;
  dataPoints: MedicationUsageMonthPoint[];
}

// Medication Expiration Tracking & FEFO Redistribution
export interface MedicationBatchItem {
  id: string;
  batchNumber: string;
  medicineName: string;
  category: string;
  dosageForm: string;
  currentFacility: string;
  facilityType: 'Central Medical Store' | 'Sub-County Hospital' | 'Rural Dispensary' | 'Community Clinic';
  stockUnits: number;
  unitCostFormatted: string;
  manufactureDate: string;
  expiryDate: string; // YYYY-MM-DD
  daysToExpiry: number;
  storageCondition: 'Cold-Chain (2-8°C)' | 'Room Temp (<25°C)' | 'Controlled Frozen';
  status: 'critical' | 'warning' | 'stable';
  redistributionCandidate: boolean;
  burnRateAtFacilityPerDay: number;
  recommendedDestination?: {
    facilityName: string;
    facilityType: string;
    burnRatePerDay: number;
    salvageEfficiencyPercent: number;
    distanceKm: number;
  };
  isRedistributed?: boolean;
  transferManifestId?: string;
}

// Doctor Consultation Listing & Profiles
export interface DoctorConsultationListing {
  id: string;
  name: string;
  specialty: string;
  hospital: string;
  country: string;
  registrationNumber: string;
  feeAmount: number;
  currency: string;
  rating: number;
  reviewsCount: number;
  availableSlots: string[];
  telehealthSupported: boolean;
  clinicVisitSupported: boolean;
  avatarUrl?: string;
  bio: string;
}

// Self-Medication & Prescription Products
export interface SelfMedicationCatalogItem {
  id: string;
  name: string;
  category: string;
  dosage: string;
  form: string;
  packSize: string;
  unitPrice: number;
  currency: string;
  inStock: boolean;
  pharmacyName: string;
  pharmacyLocation: string;
  requiresPrescription: boolean;
  description: string;
  usageInstructions: string;
}

// Doctor Clinical SubTabs & Feature Routing
export type DoctorSubTab =
  | 'queue'
  | 'copilot'
  | 'telehealth'
  | 'rx'
  | 'practice'
  | 'radiology-ov'
  | 'pharmacy-ov'
  | 'lab-ov'
  | 'chw-ov'
  | 'epidemic-ov';

// Community Health Worker SubTabs & Feature Routing
export type ChwSubTab =
  | 'household'
  | 'screening'
  | 'muac'
  | 'rdt'
  | 'referrals'
  | 'offline';

// National Command Center Government SubTabs & Feature Routing
export type GovernmentSubTab =
  | 'outbreak'
  | 'surveillance'
  | 'icu'
  | 'stockpile'
  | 'directives'
  | 'supply-chain'
  | 'equity';

// AI Advance, Ethics & Super Admin SubTabs & Feature Routing
export type AdminSubTab =
  | 'roles'
  | 'all-data'
  | 'governance'
  | 'malabo'
  | 'killswitch'
  | 'audit';

// Payment Settlement Record & Ledger
export interface PaymentSettlementItem {
  id: string;
  settlementNumber: string;
  date: string;
  timestamp: string;
  category: 'doctor_consultation' | 'self_medication';
  title: string;
  beneficiaryName: string;
  beneficiaryRole: string;
  beneficiaryRegistrationId: string;
  amount: number;
  currency: string;
  feeBreakdown: {
    serviceFee: number;
    platformEscrow: number;
    facilityOrDispensaryFee: number;
    subsidiesApplied: number;
    totalPaid: number;
  };
  paymentMethod: 'mpesa' | 'mtn_momo' | 'airtel_money' | 'orange_money' | 'card' | 'sovereign_wallet';
  paymentAccountReference: string;
  status: 'complete' | 'settled' | 'escrow_cleared' | 'pending';
  transactionHash: string;
  qrCodeToken: string;
  notes: string;
  relatedAppointmentId?: string;
}
