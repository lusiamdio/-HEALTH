import React from 'react';
import { UserRole } from '../types';

export interface RoleToolDefinition {
  id: string;
  name: string;
  shortDesc: string;
  category: 'clinical' | 'field' | 'diagnostic' | 'supply' | 'surveillance' | 'governance' | 'patient';
  iconName: string;
  permissionLevel: 'Level 1: Personal' | 'Level 2: Community' | 'Level 3: Clinical' | 'Level 4: Specialist' | 'Level 5: National';
  isExclusive: boolean;
}

export interface RoleDefinition {
  role: UserRole;
  title: string;
  subtitle: string;
  badge: string;
  clearanceLevel: string;
  definition: string;
  targetDashboard: string;
  colorScheme: {
    primary: string;
    bgBadge: string;
    border: string;
    text: string;
  };
  allowedFeatures: string[];
  restrictedFeatures: string[];
  tools: RoleToolDefinition[];
}

export const SYSTEM_ROLE_DEFINITIONS: Record<UserRole, RoleDefinition> = {
  patient: {
    role: 'patient',
    title: 'Patient Portal',
    subtitle: 'Personal Care & Health Records',
    badge: 'Health Vault',
    clearanceLevel: 'Personal (AAL3)',
    definition:
      'Personal health records, vitals tracking, appointments, digital wallet, and biometric payment authorization.',
    targetDashboard: 'Patient Health & Family Dashboard',
    colorScheme: {
      primary: '#00A88F',
      bgBadge: 'bg-rose-50 text-rose-700 border-rose-200',
      border: 'border-rose-300',
      text: 'text-rose-600',
    },
    allowedFeatures: [
      'Vital Signs Tracking (BP, Glucose, SpO2, BMI)',
      'Upcoming Consultations & Rescheduling',
      'Medication Reminders & Adherence',
      'Digital Health Wallet & Balance',
      'Biometric Escrow Authorization',
      'Consultation Settlements & Receipts',
      'Self-Medication OTC Ordering',
      'FHIR R4 Health Record Export',
      'Clinician Consent & Privacy Controls',
      'Multilingual AI Health Navigator',
    ],
    restrictedFeatures: [
      'Clinical Queue & SOAP Documentation',
      'Prescription Pad & Pharmacopeia Overrides',
      'Diagnostic Radiology AI Models',
      'National Outbreak Quarantine Declarations',
      'Specimen Accessioning & PCR Assays',
    ],
    tools: [
      {
        id: 'tool-wallet',
        name: 'Digital Health Wallet',
        shortDesc: 'Manage medical funds and top-ups via Mobile Money or Card',
        category: 'patient',
        iconName: 'Wallet',
        permissionLevel: 'Level 1: Personal',
        isExclusive: true,
      },
      {
        id: 'tool-biometric-pay',
        name: 'Biometric Payments',
        shortDesc: 'Touch/Face ID authorization for medical consultation fees',
        category: 'patient',
        iconName: 'Fingerprint',
        permissionLevel: 'Level 1: Personal',
        isExclusive: true,
      },
      {
        id: 'tool-vitals-logger',
        name: 'Vitals Synchronizer',
        shortDesc: 'Sync Bluetooth blood pressure cuffs, glucometers, and wearables',
        category: 'patient',
        iconName: 'Activity',
        permissionLevel: 'Level 1: Personal',
        isExclusive: false,
      },
      {
        id: 'tool-fhir-export',
        name: 'FHIR R4 Exporter',
        shortDesc: 'Export longitudinal health records for hospital referrals',
        category: 'patient',
        iconName: 'FileCode',
        permissionLevel: 'Level 1: Personal',
        isExclusive: true,
      },
      {
        id: 'tool-consent-gate',
        name: 'Consent Manager',
        shortDesc: 'Manage clinician access to personal health records',
        category: 'patient',
        iconName: 'ShieldCheck',
        permissionLevel: 'Level 1: Personal',
        isExclusive: true,
      },
    ],
  },

  doctor: {
    role: 'doctor',
    title: 'Doctor Workspace',
    subtitle: 'Clinical Care & Telemedicine',
    badge: 'Clinical L3',
    clearanceLevel: 'Physician L3',
    definition:
      'Diagnostic evaluations, SOAP documentation, e-prescriptions, and telehealth consultations.',
    targetDashboard: 'Doctor Clinical Workspace & Telemedicine Queue',
    colorScheme: {
      primary: '#00A88F',
      bgBadge: 'bg-teal-50 text-teal-700 border-teal-200',
      border: 'border-teal-300',
      text: 'text-teal-600',
    },
    allowedFeatures: [
      'Patient Clinical Queue with Acuity Flags',
      'AI SOAP Copilot with Voice Dictation',
      'Differential Diagnoses with WHO Afro Guidelines',
      'Digital Prescription Pad with Interaction Checks',
      'Encrypted Telehealth Virtual Clinic',
      'Peer Radiology DICOM Imaging Review',
      'Lab Diagnostic Order Dispatcher',
      'Emergency Ambulance Escalation',
    ],
    restrictedFeatures: [
      'Patient Digital Wallet Withdrawals',
      'National Outbreak Quarantine Policy',
      'DICOM AI Model Retraining',
      'Cold-Chain Vaccine Accessioning',
    ],
    tools: [
      {
        id: 'tool-soap-copilot',
        name: 'SOAP Copilot',
        shortDesc: 'Generates structured SOAP clinical notes from patient vitals and symptoms',
        category: 'clinical',
        iconName: 'Cpu',
        permissionLevel: 'Level 3: Clinical',
        isExclusive: true,
      },
      {
        id: 'tool-rx-pad',
        name: 'E-Prescription Pad',
        shortDesc: 'Prescribe regimens with automated allergy and interaction checks',
        category: 'clinical',
        iconName: 'Pill',
        permissionLevel: 'Level 3: Clinical',
        isExclusive: true,
      },
      {
        id: 'tool-telehealth',
        name: 'Telehealth Suite',
        shortDesc: 'Encrypted HD video and low-bandwidth audio virtual consultations',
        category: 'clinical',
        iconName: 'Video',
        permissionLevel: 'Level 3: Clinical',
        isExclusive: true,
      },
      {
        id: 'tool-radiology-referral',
        name: 'PACS Imaging Requisition',
        shortDesc: 'Order chest X-ray CAD4TB triage and peer radiology review',
        category: 'clinical',
        iconName: 'Eye',
        permissionLevel: 'Level 3: Clinical',
        isExclusive: false,
      },
    ],
  },

  chw: {
    role: 'chw',
    title: 'Community Health Worker Hub',
    subtitle: 'Frontline Care & Offline Triage',
    badge: 'Field Offline L2',
    clearanceLevel: 'Field Responder L2',
    definition:
      'Household health surveillance, infant malnutrition triage, rapid testing, and rural referrals.',
    targetDashboard: 'Community Health Worker Field Screening & Mesh Dashboard',
    colorScheme: {
      primary: '#059669',
      bgBadge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      border: 'border-emerald-300',
      text: 'text-emerald-600',
    },
    allowedFeatures: [
      'Offline Household Screening with GPS Tagging',
      'Rapid Malnutrition (MUAC) Calculator',
      'Point-of-Care Rapid Diagnostics (Malaria, HIV)',
      'Immunization & Vaccine Verification',
      'Offline Mesh Sync & Audit Logs',
      'Rural Emergency Ambulance Dispatch',
    ],
    restrictedFeatures: [
      'Prescription of Controlled Narcotics',
      'Invasive Diagnostic Procedure Approvals',
      'National Health Cloud Policy Administration',
    ],
    tools: [
      {
        id: 'tool-gps-screening',
        name: 'Offline GPS Screener',
        shortDesc: 'Capture household demographics, vitals, and GPS without network connectivity',
        category: 'field',
        iconName: 'MapPin',
        permissionLevel: 'Level 2: Community',
        isExclusive: true,
      },
      {
        id: 'tool-muac-calc',
        name: 'MUAC Calculator',
        shortDesc: 'Mid-Upper Arm Circumference tape triage for infant acute malnutrition',
        category: 'field',
        iconName: 'HeartPulse',
        permissionLevel: 'Level 2: Community',
        isExclusive: true,
      },
      {
        id: 'tool-mesh-sync',
        name: 'Mesh Synchronizer',
        shortDesc: 'Batch queues encrypted visits and syncs when within connectivity range',
        category: 'field',
        iconName: 'RefreshCw',
        permissionLevel: 'Level 2: Community',
        isExclusive: true,
      },
    ],
  },

  pharmacist: {
    role: 'pharmacist',
    title: 'Pharmacy & Cold Chain',
    subtitle: 'Essential Medicines & Dispensation',
    badge: 'Supply Sovereign',
    clearanceLevel: 'Pharmacist L3',
    definition:
      'Medicine availability, barcode authentication to detect counterfeits, FEFO shelf-life rotation, and cold chain safety.',
    targetDashboard: 'Pharmacy & Cold-Chain Inventory Dashboard',
    colorScheme: {
      primary: '#D97706',
      bgBadge: 'bg-amber-50 text-amber-700 border-amber-200',
      border: 'border-amber-300',
      text: 'text-amber-600',
    },
    allowedFeatures: [
      'Essential Medicines Shortage Tracker',
      'Counterfeit Drug Barcode Verification',
      'FEFO Expiration Redistribution',
      'Cold-Chain Temperature Logger (2°C - 8°C)',
      'Digital Prescription Dispensation',
    ],
    restrictedFeatures: [
      'Invasive Diagnostic Surgery Approvals',
      'Direct Radiologist DICOM AI Model Audits',
      'Patient Escrow Fund Seizures',
    ],
    tools: [
      {
        id: 'tool-counterfeit-scanner',
        name: 'Counterfeit Scanner',
        shortDesc: 'Scan 2D barcodes to verify batch legitimacy against national drug registry',
        category: 'supply',
        iconName: 'QrCode',
        permissionLevel: 'Level 3: Clinical',
        isExclusive: true,
      },
      {
        id: 'tool-fefo-redistribution',
        name: 'FEFO Expiry Redistribution',
        shortDesc: 'Identifies medicines near expiry and redistributes to high-demand clinics',
        category: 'supply',
        iconName: 'Calendar',
        permissionLevel: 'Level 3: Clinical',
        isExclusive: true,
      },
      {
        id: 'tool-stock-pooling',
        name: 'Inter-Facility Stock Pooler',
        shortDesc: 'Dispatches emergency medicine transfer requests between regional clinics',
        category: 'supply',
        iconName: 'Truck',
        permissionLevel: 'Level 3: Clinical',
        isExclusive: true,
      },
    ],
  },

  lab: {
    role: 'lab',
    title: 'Diagnostic Laboratory',
    subtitle: 'Pathology & Specimen Analysis',
    badge: 'Lab Protocol L3',
    clearanceLevel: 'Pathologist L3',
    definition:
      'Specimen intake, barcode chain of custody, multi-analyte assays, and critical lab value alerts.',
    targetDashboard: 'Diagnostic Laboratory & Pathology Hub',
    colorScheme: {
      primary: '#0891B2',
      bgBadge: 'bg-cyan-50 text-cyan-700 border-cyan-200',
      border: 'border-cyan-300',
      text: 'text-cyan-600',
    },
    allowedFeatures: [
      'Specimen Intake & Barcode Accessioning',
      'Multi-Assay Diagnostic Bench (qPCR, GeneXpert)',
      'Critical Lab Value Physician Dispatcher',
      'Quality Control & Calibration Logs',
      'Chain of Custody & Bio-Safety Compliance',
    ],
    restrictedFeatures: [
      'Prescription Pad Sign-Off',
      'National Outbreak Legislation',
      'Telehealth Billing',
    ],
    tools: [
      {
        id: 'tool-specimen-chain',
        name: 'Specimen Tracker',
        shortDesc: 'Cold-chain transport logistics, temperature tags, and intake timestamps',
        category: 'diagnostic',
        iconName: 'Microscope',
        permissionLevel: 'Level 3: Clinical',
        isExclusive: true,
      },
      {
        id: 'tool-assay-bench',
        name: 'Assay Result Bench',
        shortDesc: 'Enter verified qPCR, GeneXpert, and rapid diagnostic assay results',
        category: 'diagnostic',
        iconName: 'CheckCircle2',
        permissionLevel: 'Level 3: Clinical',
        isExclusive: true,
      },
      {
        id: 'tool-critical-alert',
        name: 'Critical Value Alert',
        shortDesc: 'Alerts clinicians when lab values exceed critical safety bounds',
        category: 'diagnostic',
        iconName: 'AlertTriangle',
        permissionLevel: 'Level 3: Clinical',
        isExclusive: true,
      },
    ],
  },

  government: {
    role: 'government',
    title: 'Command Center',
    subtitle: 'Epidemic Intelligence & Directives',
    badge: 'National Command L5',
    clearanceLevel: 'Authority L5',
    definition:
      'Outbreak surveillance, hospital bed capacity, strategic medical reserves, and emergency directives.',
    targetDashboard: 'National Command & Epidemic Intelligence Center',
    colorScheme: {
      primary: '#2563EB',
      bgBadge: 'bg-blue-50 text-blue-700 border-blue-200',
      border: 'border-blue-300',
      text: 'text-blue-600',
    },
    allowedFeatures: [
      'Real-Time Outbreak Surveillance Heatmap',
      'Early Warning Alert & Response System (EWARS)',
      'Hospital Bed & ICU Ventilator Capacity',
      'Strategic Sovereign Drug Stockpiles',
      'National Health Emergency Directives',
    ],
    restrictedFeatures: [
      'Private Health Record Browsing',
      'Individual Telemedicine Prescriptions',
      'Laboratory Pipetting Logs',
    ],
    tools: [
      {
        id: 'tool-ewars-map',
        name: 'Outbreak Heatmap',
        shortDesc: 'Aggregates GPS screenings and admissions into real-time contagion maps',
        category: 'surveillance',
        iconName: 'Building2',
        permissionLevel: 'Level 5: National',
        isExclusive: true,
      },
      {
        id: 'tool-stockpile-monitor',
        name: 'Strategic Stockpile',
        shortDesc: 'Monitors sovereign reserves of essential medicines and vaccines',
        category: 'surveillance',
        iconName: 'Layers',
        permissionLevel: 'Level 5: National',
        isExclusive: true,
      },
      {
        id: 'tool-policy-broadcast',
        name: 'Directive Broadcaster',
        shortDesc: 'Broadcasts emergency clinical directives and advisories across facilities',
        category: 'surveillance',
        iconName: 'Radio',
        permissionLevel: 'Level 5: National',
        isExclusive: true,
      },
    ],
  },

  admin: {
    role: 'admin',
    title: 'Admin & AI Ethics',
    subtitle: 'System Management & Model Governance',
    badge: 'Super Admin L5',
    clearanceLevel: 'System Sovereign L5',
    definition:
      'Full administrative oversight across all system roles, real-time data inspection, AI model audits, and governance.',
    targetDashboard: 'Super Admin Role Management & AI Governance Center',
    colorScheme: {
      primary: '#9333EA',
      bgBadge: 'bg-purple-50 text-purple-700 border-purple-200',
      border: 'border-purple-300',
      text: 'text-purple-600',
    },
    allowedFeatures: [
      'Real-Time Management of All System Roles',
      'User Role & Credential Provisioning',
      'Live Cross-Role Data Vault & Inspection',
      'Role Performance Monitoring & KPIs',
      'Demographic AI Model Bias Auditing',
      'Data Sovereignty Compliance (Malabo, NDPR)',
      'Model Drift & False Positive Tracking',
      'Emergency Algorithmic Killswitch',
      'Tamper-Proof Audit Ledger Stream',
    ],
    restrictedFeatures: [],
    tools: [
      {
        id: 'tool-role-admin',
        name: 'Role Management Hub',
        shortDesc: 'Provision, assign, and manage accounts across all system roles',
        category: 'governance',
        iconName: 'Users',
        permissionLevel: 'Level 5: National',
        isExclusive: true,
      },
      {
        id: 'tool-role-monitor',
        name: 'Role Data Monitor',
        shortDesc: 'Inspect live records and telemetry across all system roles',
        category: 'governance',
        iconName: 'Activity',
        permissionLevel: 'Level 5: National',
        isExclusive: true,
      },
      {
        id: 'tool-bias-audit',
        name: 'Model Bias Evaluator',
        shortDesc: 'Audit diagnostic AI models for fairness across demographic groups',
        category: 'governance',
        iconName: 'Shield',
        permissionLevel: 'Level 5: National',
        isExclusive: true,
      },
      {
        id: 'tool-sovereignty-cert',
        name: 'Data Sovereignty Certifier',
        shortDesc: 'Verifies data residency and compliance without foreign export',
        category: 'governance',
        iconName: 'Lock',
        permissionLevel: 'Level 5: National',
        isExclusive: true,
      },
      {
        id: 'tool-ethical-killswitch',
        name: 'Model Killswitch',
        shortDesc: 'Deactivates malfunctioning models with instant protocol fallback',
        category: 'governance',
        iconName: 'AlertTriangle',
        permissionLevel: 'Level 5: National',
        isExclusive: true,
      },
    ],
  },

  researcher: {
    role: 'researcher',
    title: 'Health Data Lab',
    subtitle: 'Population Research & Analytics',
    badge: 'Research L4',
    clearanceLevel: 'Research L4',
    definition:
      'De-identified, privacy-protected pan-African health datasets for disease modeling and health analytics.',
    targetDashboard: 'Health Data Lab & Research Datasets',
    colorScheme: {
      primary: '#7C3AED',
      bgBadge: 'bg-purple-50 text-purple-700 border-purple-200',
      border: 'border-purple-300',
      text: 'text-purple-600',
    },
    allowedFeatures: [
      'De-Identified Longitudinal Datasets (k=50)',
      'Differential Privacy Protected Query Engine',
      'Ethics Review Board (IRB) Token Verification',
      'Disease Climate-Correlation Regression Models',
    ],
    restrictedFeatures: [
      'Raw Patient PII Access',
      'Clinical Prescription Pad Signing',
      'Hospital Bed Allocations',
    ],
    tools: [
      {
        id: 'tool-data-query',
        name: 'Research Query Engine',
        shortDesc: 'Query anonymized encounters with differential privacy guarantees',
        category: 'governance',
        iconName: 'Database',
        permissionLevel: 'Level 4: Specialist',
        isExclusive: true,
      },
      {
        id: 'tool-irb-token',
        name: 'IRB Access Token Generator',
        shortDesc: 'Generates verification proofs for peer-reviewed academic studies',
        category: 'governance',
        iconName: 'Key',
        permissionLevel: 'Level 4: Specialist',
        isExclusive: true,
      },
    ],
  },
};
