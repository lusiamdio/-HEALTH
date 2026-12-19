import type { UserRole } from '../../types';

export interface RoleAuthExperience {
  role: UserRole;
  code: string;
  identityTitle: string;
  roleTitle: string;
  classification: string;
  shortDescription: string;
  accentHex: string;
  accentSoft: string;
  secondaryHex: string;
  bgGradient: string;
  panelBorder: string;
  idFieldLabel: string;
  idFieldPlaceholder: string;
  secondaryIdLabel: string;
  secondaryIdPlaceholder: string;
  requiresMfa: boolean;
  mfaLabel: string;
  supportsBiometric: boolean;
  supportsPinOption?: boolean;
  badgeText: string;
  stageTag: string;
  demoNotice?: string;
  securityNote?: string;
  features: string[];
}

export const ROLE_AUTH_EXPERIENCES: RoleAuthExperience[] = [
  {
    role: 'patient',
    code: '01',
    identityTitle: 'SOVEREIGN HEALTH VAULT',
    roleTitle: 'Patient & Family Member',
    classification: 'LEVEL 1 · PERSONAL VAULT',
    shortDescription:
      'Welcoming personal care vault for vitals, wallet settlements, family access, and AI health navigation.',
    accentHex: '#14B8A6',
    accentSoft: 'rgba(20, 184, 166, 0.16)',
    secondaryHex: '#7DD3FC',
    bgGradient: 'radial-gradient(ellipse 80% 70% at 20% 25%, rgba(20,184,166,0.22), transparent 60%), radial-gradient(ellipse 65% 65% at 80% 80%, rgba(125,211,252,0.16), transparent 60%), #04131E',
    panelBorder: 'border-teal-400/25',
    idFieldLabel: 'Patient Email, Phone or Health ID',
    idFieldPlaceholder: 'patient@domain.com or KE-PT-001',
    secondaryIdLabel: 'Family Member Access Code (Optional)',
    secondaryIdPlaceholder: 'FAM-2026-XXXX',
    requiresMfa: false,
    mfaLabel: 'Optional OTP verification',
    supportsBiometric: true,
    badgeText: 'Biometric Wallet Ready',
    stageTag: 'Personal Care Space',
    features: [
      'Personal health metrics & timeline',
      'Digital health wallet & receipts',
      'Device-verified payment consent',
      'Multilingual AI care navigation',
    ],
  },
  {
    role: 'doctor',
    code: '02',
    identityTitle: 'CLINICAL CLEARANCE L3',
    roleTitle: 'Physician / Specialist',
    classification: 'LEVEL 3 · CLINICAL WORKSTATION',
    shortDescription:
      'Precision clinical station with telemedicine queue, automated SOAP notes, imaging, and e-prescribing.',
    accentHex: '#0EA5E9',
    accentSoft: 'rgba(14, 165, 233, 0.18)',
    secondaryHex: '#22D3EE',
    bgGradient: 'radial-gradient(ellipse 75% 65% at 25% 20%, rgba(14,165,233,0.22), transparent 60%), radial-gradient(ellipse 60% 60% at 85% 75%, rgba(34,211,238,0.14), transparent 60%), #03101D',
    panelBorder: 'border-sky-400/25',
    idFieldLabel: 'Institutional Email or Medical License',
    idFieldPlaceholder: 'dr.name@hospital.org or KMPDC-4421',
    secondaryIdLabel: 'Medical Registration Number',
    secondaryIdPlaceholder: 'KMPDC / MDCN / HPCSA Reg. ID',
    requiresMfa: true,
    mfaLabel: 'Clinician 2FA Challenge',
    supportsBiometric: true,
    badgeText: 'L3 Verified Credentials',
    stageTag: 'Diagnostic Workstation',
    features: [
      'Telemedicine video consultations',
      'Acuity-sorted clinical triage queue',
      'Automated SOAP note drafting',
      'Signed electronic prescription pad',
    ],
  },
  {
    role: 'chw',
    code: '03',
    identityTitle: 'FIELD OFFLINE CERTIFIED',
    roleTitle: 'Community Health Worker',
    classification: 'LEVEL 2 · EDGE FIELD NODE',
    shortDescription:
      'Mobile-first field intelligence built for GPS household visits, MUAC screening, and offline sync.',
    accentHex: '#22C55E',
    accentSoft: 'rgba(34, 197, 94, 0.16)',
    secondaryHex: '#F59E0B',
    bgGradient: 'radial-gradient(ellipse 80% 65% at 18% 30%, rgba(34,197,94,0.20), transparent 60%), radial-gradient(ellipse 55% 60% at 82% 75%, rgba(245,158,11,0.14), transparent 60%), #06150E',
    panelBorder: 'border-emerald-400/25',
    idFieldLabel: 'Field Worker Email or Worker ID',
    idFieldPlaceholder: 'chw@region.org or CHW-KE-104',
    secondaryIdLabel: 'Field Registration / Zone Code',
    secondaryIdPlaceholder: 'ZONE-TRK-04',
    requiresMfa: false,
    mfaLabel: 'Offline device verification',
    supportsBiometric: true,
    supportsPinOption: true,
    badgeText: 'Offline Mesh Ready',
    stageTag: 'Field Intelligence',
    features: [
      'GPS household mapping & intake',
      'MUAC malnutrition triage scoring',
      'Zero-signal offline record capture',
      'Automatic outbox reconciliation',
    ],
  },
  {
    role: 'pharmacist',
    code: '04',
    identityTitle: 'SUPPLY CHAIN SOVEREIGN',
    roleTitle: 'Pharmacist & Cold-Chain',
    classification: 'LEVEL 3 · PHARMACY LOGISTICS',
    shortDescription:
      'Precision pharmaceutical depot hub with 2D counterfeit verification, FEFO rotation, and cold-chain alerts.',
    accentHex: '#10B981',
    accentSoft: 'rgba(16, 185, 129, 0.18)',
    secondaryHex: '#67E8F9',
    bgGradient: 'radial-gradient(ellipse 75% 65% at 25% 25%, rgba(16,185,129,0.20), transparent 60%), radial-gradient(ellipse 60% 60% at 80% 80%, rgba(103,232,249,0.14), transparent 60%), #041512',
    panelBorder: 'border-emerald-300/25',
    idFieldLabel: 'Pharmacy Email or Registration ID',
    idFieldPlaceholder: 'pharm@depot.org or PPB-9821',
    secondaryIdLabel: 'Facility / Depot Identifier',
    secondaryIdPlaceholder: 'DEPOT-NBO-CENTRAL',
    requiresMfa: true,
    mfaLabel: 'Dispensary MFA Challenge',
    supportsBiometric: true,
    badgeText: 'Cold-Chain Monitored',
    stageTag: 'Pharmaceutical Logistics',
    features: [
      'Real-time medicine shortage tracking',
      '2D barcode counterfeit screening',
      'FEFO shelf-life redistribution',
      'Regional depot inventory pooling',
    ],
  },
  {
    role: 'lab',
    code: '05',
    identityTitle: 'ACCESSION PROTOCOL V2',
    roleTitle: 'Diagnostic Lab Specialist',
    classification: 'LEVEL 3 · MOLECULAR DIAGNOSTICS',
    shortDescription:
      'Molecular diagnostics workspace for specimen chain of custody, QR intake, and PCR turnaround tracking.',
    accentHex: '#8B5CF6',
    accentSoft: 'rgba(139, 92, 246, 0.20)',
    secondaryHex: '#22D3EE',
    bgGradient: 'radial-gradient(ellipse 75% 65% at 20% 25%, rgba(139,92,246,0.24), transparent 60%), radial-gradient(ellipse 60% 60% at 85% 75%, rgba(34,211,238,0.14), transparent 60%), #0A071B',
    panelBorder: 'border-violet-400/25',
    idFieldLabel: 'Lab Specialist Email or ID',
    idFieldPlaceholder: 'lab@diagnostics.org or KMLTTB-301',
    secondaryIdLabel: 'Laboratory Facility ID',
    secondaryIdPlaceholder: 'LAB-REF-02',
    requiresMfa: true,
    mfaLabel: 'Accession Protocol MFA',
    supportsBiometric: true,
    badgeText: 'Chain of Custody V2',
    stageTag: 'Molecular Laboratory',
    features: [
      'Tamper-sealed specimen custody',
      'QR barcode intake & handoffs',
      'Multi-assay PCR benchmarks',
      'Solar cold-storage telemetry',
    ],
  },
  {
    role: 'government',
    code: '06',
    identityTitle: 'NATIONAL COMMAND ACCESS',
    roleTitle: 'National Command & Surveillance',
    classification: 'LEVEL 4 · PUBLIC HEALTH COMMAND',
    shortDescription:
      'Continental outbreak intelligence centre tracking malaria, cholera, mpox, hospital capacity, and DHIS2 feeds.',
    accentHex: '#F43F5E',
    accentSoft: 'rgba(244, 63, 94, 0.18)',
    secondaryHex: '#06B6D4',
    bgGradient: 'radial-gradient(ellipse 75% 65% at 22% 25%, rgba(244,63,94,0.20), transparent 60%), radial-gradient(ellipse 65% 60% at 82% 78%, rgba(6,182,212,0.15), transparent 60%), #050814',
    panelBorder: 'border-rose-400/25',
    idFieldLabel: 'Government Email or Agency ID',
    idFieldPlaceholder: 'director@moh.gov or MOH-KE-009',
    secondaryIdLabel: 'National Agency Clearance Code',
    secondaryIdPlaceholder: 'EOC-SURV-L4',
    requiresMfa: true,
    mfaLabel: 'High-Assurance MFA / Key',
    supportsBiometric: true,
    badgeText: 'High-Assurance EOC',
    stageTag: 'Epidemic Command',
    demoNotice: 'Map hotspots shown on this stage are simulated demonstration telemetry.',
    features: [
      'Malaria, cholera & mpox surveillance',
      'Continental epidemic heatmap',
      'Hospital & ICU bed capacity index',
      'DHIS2 national reporting bridge',
    ],
  },
  {
    role: 'admin',
    code: '07',
    identityTitle: 'FULL SYSTEM SOVEREIGN L5',
    roleTitle: 'Super Admin & AI Ethics',
    classification: 'LEVEL 5 · GOVERNANCE AUTHORITY',
    shortDescription:
      'Accountable infrastructure, role governance, algorithmic fairness oversight, and immutable audit control.',
    accentHex: '#F59E0B',
    accentSoft: 'rgba(245, 158, 11, 0.18)',
    secondaryHex: '#A855F7',
    bgGradient: 'radial-gradient(ellipse 70% 60% at 22% 22%, rgba(245,158,11,0.18), transparent 60%), radial-gradient(ellipse 60% 60% at 82% 80%, rgba(168,85,247,0.16), transparent 60%), #09080E',
    panelBorder: 'border-amber-400/30',
    idFieldLabel: 'Super Admin Email or Sovereign ID',
    idFieldPlaceholder: 'admin@ihealth.org or ADM-L5-001',
    secondaryIdLabel: 'Governance Authorization Ticket',
    secondaryIdPlaceholder: 'GOV-AUDIT-2026',
    requiresMfa: true,
    mfaLabel: 'Mandatory L5 Hardware / OTP MFA',
    supportsBiometric: true,
    badgeText: 'Auditable L5 Authority',
    stageTag: 'Governance & Ethics',
    securityNote:
      'Governance authority is purpose-based and audited. Private patient records remain protected by access controls.',
    features: [
      'Central role & RBAC management',
      'AI ethics & fairness monitoring',
      'Purpose-based access auditing',
      'Platform compliance oversight',
    ],
  },
  {
    role: 'researcher',
    code: '08',
    identityTitle: 'HEALTH DATA LAB',
    roleTitle: 'Health Data Researcher',
    classification: 'LEVEL 3 · DE-IDENTIFIED LAB',
    shortDescription:
      'Privacy-preserving computational research workspace for cohorts, k-anonymity, and longitudinal analytics.',
    accentHex: '#A78BFA',
    accentSoft: 'rgba(167, 139, 250, 0.18)',
    secondaryHex: '#2DD4BF',
    bgGradient: 'radial-gradient(ellipse 75% 65% at 25% 25%, rgba(167,139,250,0.22), transparent 60%), radial-gradient(ellipse 60% 60% at 80% 78%, rgba(45,212,191,0.15), transparent 60%), #070B1C',
    panelBorder: 'border-indigo-300/25',
    idFieldLabel: 'Researcher Email or Institutional ID',
    idFieldPlaceholder: 'research@institute.org or LAB-RES-88',
    secondaryIdLabel: 'Ethics / Protocol Approval ID',
    secondaryIdPlaceholder: 'IRB-2026-0412',
    requiresMfa: true,
    mfaLabel: 'Research Authorization MFA',
    supportsBiometric: true,
    badgeText: 'Differential Privacy',
    stageTag: 'Computational Research',
    features: [
      'De-identified longitudinal cohorts',
      'K-anonymity risk verification',
      'Differential privacy modeling',
      'Audited cohort JSON exports',
    ],
  },
];

export const ROLE_AUTH_MAP: Record<UserRole, RoleAuthExperience> = ROLE_AUTH_EXPERIENCES.reduce(
  (acc, item) => {
    acc[item.role] = item;
    return acc;
  },
  {} as Record<UserRole, RoleAuthExperience>
);
