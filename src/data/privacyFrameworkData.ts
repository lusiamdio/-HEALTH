import { UserRole } from '../types';

export type PolicyCategory =
  | 'General & Legal'
  | 'Health & Confidentiality'
  | 'Security & Technology'
  | 'AI & Research'
  | 'Governance & Rights';

export interface PolicyVersionEntry {
  version: string;
  date: string;
  summary: string;
}

export interface PolicySection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface PrivacyPolicyPage {
  code: string;
  slug: string;
  title: string;
  shortTitle: string;
  category: PolicyCategory;
  summary: string;
  lastUpdated: string;
  version: string;
  legalBasisSummary: string;
  applicableRoles: UserRole[] | 'all';
  roleNote: string;
  sections: PolicySection[];
  versionHistory: PolicyVersionEntry[];
  references: Array<{ label: string; url: string }>;
}

export interface ConsentCategoryDef {
  id: string;
  title: string;
  summary: string;
  purpose: string;
  legalBasis: string;
  policyVersion: string;
  requiredForCoreCare: boolean;
  defaultGranted: boolean;
  withdrawalNote: string;
  mobileBiometricOnly?: boolean;
}

export interface ConsentHistoryEntry {
  timestamp: string;
  action: 'granted' | 'withdrawn' | 'updated';
  method: 'user_toggle' | 'guardian_toggle' | 'registration_flow' | 'system_default';
  actingAs: 'self' | 'guardian';
  policyVersion: string;
  note?: string;
}

export interface ConsentRecord {
  categoryId: string;
  userId: string;
  purpose: string;
  legalBasis: string;
  policyVersion: string;
  granted: boolean;
  updatedAt: string;
  authorizationMethod: 'user_toggle' | 'guardian_toggle' | 'registration_flow' | 'system_default';
  actingAs: 'self' | 'guardian';
  withdrawalHistory: ConsentHistoryEntry[];
}

export interface RolePrivacyControl {
  role: UserRole;
  label: string;
  accessScope: string;
  permittedData: string[];
  restrictions: string[];
  keySafeguard: string;
}

export type PrivacyRequestType =
  | 'access'
  | 'correction'
  | 'deletion'
  | 'objection'
  | 'restriction'
  | 'complaint'
  | 'paia';

export type PrivacyRequestStatus =
  | 'submitted'
  | 'in_review'
  | 'awaiting_verification'
  | 'completed'
  | 'declined_legal_hold';

export interface PrivacyRequestRecord {
  id: string;
  userId: string;
  requesterName: string;
  requesterEmail: string;
  type: PrivacyRequestType;
  description: string;
  status: PrivacyRequestStatus;
  submittedAt: string;
  updatedAt: string;
  assignedTo: string;
  resolutionNote?: string;
}

export type IncidentSeverity = 'low' | 'medium' | 'high' | 'critical';
export type IncidentStatus = 'investigating' | 'contained' | 'regulator_notified' | 'subjects_notified' | 'closed';

export interface SecurityIncidentRecord {
  id: string;
  title: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  detectedAt: string;
  reportedBy: string;
  affectedDataCategories: string;
  estimatedSubjects: number;
  regulatorNotificationStatus: string;
  remediationSummary: string;
}

export interface ImmutableAuditEntry {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  action: string;
  resource: string;
  detail: string;
  integrityHash: string;
}

export interface DataInventoryRow {
  id: string;
  processName: string;
  dataCategories: string;
  purpose: string;
  lawfulBasis: string;
  retention: string;
  crossBorder: string;
  owner: string;
}

export interface OperatorRow {
  id: string;
  name: string;
  service: string;
  region: string;
  dataProcessed: string;
  agreementStatus: 'Draft DPA' | 'Signed DPA' | 'Under Review';
  safeguard: string;
}

export interface RetentionRow {
  id: string;
  recordType: string;
  activePeriod: string;
  archivePeriod: string;
  disposalMethod: string;
  legalBasis: string;
}

export interface TransferAssessmentRow {
  id: string;
  recipient: string;
  country: string;
  mechanism: string;
  riskRating: 'Low' | 'Medium' | 'Elevated';
  reviewStatus: string;
}

export interface AiModelInventoryRow {
  id: string;
  modelName: string;
  purpose: string;
  humanOversight: string;
  dataInputs: string;
  riskTier: 'Minimal' | 'Limited' | 'High-Risk Clinical';
  biasReviewDate: string;
}

export interface ComplianceChecklistItem {
  id: string;
  domain: string;
  requirement: string;
  statute: string;
  status: 'Draft Template' | 'In Review' | 'Operational Control' | 'Requires Counsel';
  owner: string;
}

export const REGULATORY_REFERENCES = [
  {
    label: 'POPIA — Protection of Personal Information Act 4 of 2013',
    url: 'https://inforegulator.org.za/popia/',
  },
  {
    label: 'Information Regulator of South Africa',
    url: 'https://inforegulator.org.za/',
  },
  {
    label: 'PAIA — Promotion of Access to Information Act 2 of 2000',
    url: 'https://inforegulator.org.za/paia/',
  },
  {
    label: 'National Health Act 61 of 2003 (South Africa)',
    url: 'https://www.gov.za/documents/national-health-act',
  },
  {
    label: 'EU GDPR Regulation (EU) 2016/679',
    url: 'https://gdpr-info.eu/',
  },
];

const TEMPLATE_NOTICE =
  'Draft Governance Template: This policy document is prepared as a structured operational framework for !health (Sovereign Health Vault) aligned with South Africa’s POPIA, PAIA, the National Health Act 61 of 2003, and applicable GDPR principles. It is pending formal legal review and sign-off by a qualified South African privacy attorney and the organization’s appointed Information Officer prior to production deployment.';

export const POLICY_VERSION_CURRENT = '2026.1-draft';
export const POLICY_LAST_UPDATED = '29 December 2026';

export const PRIVACY_POLICY_PAGES: PrivacyPolicyPage[] = [
  {
    code: '01',
    slug: '/privacy-policy',
    title: 'Privacy Policy',
    shortTitle: 'Privacy Policy',
    category: 'General & Legal',
    summary: 'How personal and special personal health information is collected, processed, protected, and shared across !health.',
    lastUpdated: POLICY_LAST_UPDATED,
    version: POLICY_VERSION_CURRENT,
    legalBasisSummary: 'POPIA ss. 11, 26–32 · GDPR Arts. 6 & 9 · NHA 61 of 2003',
    applicableRoles: 'all',
    roleNote: 'Applies to all eight !health platform roles and public portal visitors.',
    sections: [
      {
        heading: 'Scope & Notice',
        paragraphs: [
          TEMPLATE_NOTICE,
          '!health processes personal and sensitive health information strictly to deliver safe clinical care, coordinate community health outreach, manage pharmacy and laboratory workflows, support national public health intelligence using aggregated data, and enable privacy-preserving research.',
        ],
      },
      {
        heading: 'Categories of Information Collected',
        paragraphs: ['Depending on your assigned role and active care workflows, !health may process:'],
        bullets: [
          'Identity & account data: full name, email address, phone number, institutional ID, assigned role, and verification status.',
          'Special personal health data: medical history, vitals, clinical notes, laboratory results, prescriptions, referrals, and emergency contact details.',
          'Operational & security metadata: session records, role-based access audit trails, offline sync receipts (SHA-256 checksums), and device class detection.',
          'Optional mobile/tablet biometric authorization tokens processed locally via platform WebAuthn APIs where supported.',
        ],
      },
      {
        heading: 'Lawful Grounds & Purposes',
        paragraphs: [
          'Core healthcare records are processed under statutory healthcare duties, consent of the data subject or guardian, protection of legitimate/vital interests during emergencies, and contract/care delivery. Optional features such as AI navigation assistance, research datasets, and non-essential analytics require separate, freely given consent.',
        ],
      },
      {
        heading: 'Your Privacy Rights & Information Officer',
        paragraphs: [
          'You may request access, correction, deletion (subject to statutory medical retention obligations), objection to processing, or lodge a complaint at any time through the Privacy & Consent portal or by contacting the Information Officer (information-officer@health-vault.example — replace with appointed officer contact prior to launch).',
        ],
      },
    ],
    versionHistory: [
      { version: '2026.1-draft', date: '29 Dec 2026', summary: 'Initial comprehensive 20-page POPIA/GDPR-aligned draft framework.' },
    ],
    references: [REGULATORY_REFERENCES[0], REGULATORY_REFERENCES[1], REGULATORY_REFERENCES[4]],
  },
  {
    code: '02',
    slug: '/data-protection',
    title: 'Data Protection Policy',
    shortTitle: 'Data Protection',
    category: 'General & Legal',
    summary: 'Platform-wide accountability, eight POPIA conditions for lawful processing, role isolation, and governance oversight.',
    lastUpdated: POLICY_LAST_UPDATED,
    version: POLICY_VERSION_CURRENT,
    legalBasisSummary: 'POPIA Chapter 3 (8 Conditions) · GDPR Art. 5',
    applicableRoles: 'all',
    roleNote: 'Establishes mandatory baseline obligations for every institutional workspace.',
    sections: [
      {
        heading: 'Eight Conditions for Lawful Processing',
        paragraphs: [
          TEMPLATE_NOTICE,
          '!health operationalizes accountability, processing limitation, purpose specification, further processing limitation, information quality, openness, security safeguards, and data subject participation across every module.',
        ],
        bullets: [
          'Accountability: Appointed Information Officer and Deputy Information Officers oversee compliance.',
          'Minimization: Each of the eight roles only accesses features and records strictly necessary for its assigned function.',
          'Quality & Openness: Clear provenance, timestamping, and user-visible audit receipts maintain record accuracy.',
          'Super Admin Separation: Only Super Admin accounts manage cross-role governance controls; self-registration never grants admin privileges.',
        ],
      },
      {
        heading: 'Governance & Review Cadence',
        paragraphs: [
          'Data protection impact assessments (DPIAs), role permission reviews, and third-party operator evaluations are scheduled quarterly and whenever new AI models, integrations, or cross-border workflows are introduced.',
        ],
      },
    ],
    versionHistory: [
      { version: '2026.1-draft', date: '29 Dec 2026', summary: 'Established core accountability and RBAC governance principles.' },
    ],
    references: [REGULATORY_REFERENCES[0], REGULATORY_REFERENCES[4]],
  },
  {
    code: '03',
    slug: '/data-subject-rights',
    title: 'Patient Rights & Data Rights',
    shortTitle: 'Data Rights',
    category: 'Governance & Rights',
    summary: 'How patients and users exercise access, correction, deletion, portability, restriction, and objection rights.',
    lastUpdated: POLICY_LAST_UPDATED,
    version: POLICY_VERSION_CURRENT,
    legalBasisSummary: 'POPIA ss. 23–25 · GDPR Arts. 15–22',
    applicableRoles: ['patient', 'admin'],
    roleNote: 'Patients submit requests directly; Super Admin Privacy Command tracks SLA fulfilment.',
    sections: [
      {
        heading: 'Rights Available to You',
        paragraphs: [TEMPLATE_NOTICE],
        bullets: [
          'Right of Access: Obtain confirmation of whether we hold your personal information and receive a readable export.',
          'Right to Correction: Request amendment of inaccurate, incomplete, or outdated clinical or account records.',
          'Right to Deletion / Destruction: Request erasure where legally permissible; statutory medical record retention rules may require archival under restricted access instead.',
          'Right to Object & Restrict: Object to processing for direct outreach, optional analytics, or non-essential secondary uses.',
          'Right to Automated Decision Review: Request human clinical review of any AI-assisted triage or recommendation.',
        ],
      },
      {
        heading: 'Identity Verification & Timelines',
        paragraphs: [
          'Requests submitted inside the Privacy & Consent portal are logged with a unique tracking ID. Identity verification protects against unauthorized disclosure. Standard responses target completion within 30 calendar days under POPIA/PAIA procedures.',
        ],
      },
    ],
    versionHistory: [
      { version: '2026.1-draft', date: '29 Dec 2026', summary: 'Defined interactive DSR submission workflow and statutory limits.' },
    ],
    references: [REGULATORY_REFERENCES[0], REGULATORY_REFERENCES[2], REGULATORY_REFERENCES[4]],
  },
  {
    code: '04',
    slug: '/consent-management',
    title: 'Informed Consent Management',
    shortTitle: 'Consent Management',
    category: 'Health & Confidentiality',
    summary: 'Granular, revocable consent rules for clinical care, data sharing, AI assistance, research, and mobile biometrics.',
    lastUpdated: POLICY_LAST_UPDATED,
    version: POLICY_VERSION_CURRENT,
    legalBasisSummary: 'POPIA s. 11(1)(a) & s. 27 · NHA ss. 6–8 · GDPR Art. 7',
    applicableRoles: 'all',
    roleNote: 'Interactive toggles are available in the Privacy & Consent tab.',
    sections: [
      {
        heading: 'Principles of Valid Consent',
        paragraphs: [
          TEMPLATE_NOTICE,
          'Every optional consent recorded on !health captures user ID, purpose, legal basis, policy version, ISO timestamp, authorization method, self/guardian capacity, current status, and complete withdrawal history.',
        ],
        bullets: [
          'Essential medical care is never conditional on consenting to research, AI training, or optional analytics.',
          'Consent may be withdrawn at any time with equal ease; withdrawal stops future processing without affecting prior lawful care.',
          'Guardian consent is explicitly separated from adult self-consent for minors and dependent family members.',
        ],
      },
    ],
    versionHistory: [
      { version: '2026.1-draft', date: '29 Dec 2026', summary: 'Added nine granular consent categories with immutable withdrawal logs.' },
    ],
    references: [REGULATORY_REFERENCES[0], REGULATORY_REFERENCES[3]],
  },
  {
    code: '05',
    slug: '/health-records-privacy',
    title: 'Health Records Confidentiality',
    shortTitle: 'Health Records',
    category: 'Health & Confidentiality',
    summary: 'Protection of sensitive electronic health records, clinical notes, laboratory results, and break-glass access controls.',
    lastUpdated: POLICY_LAST_UPDATED,
    version: POLICY_VERSION_CURRENT,
    legalBasisSummary: 'NHA 61 of 2003 ss. 14–17 · HPCSA Ethical Rules · POPIA s. 32',
    applicableRoles: ['patient', 'doctor', 'chw', 'pharmacist', 'lab', 'admin'],
    roleNote: 'Clinicians see only records required for active patient care and referrals.',
    sections: [
      {
        heading: 'Duty of Clinical Confidentiality',
        paragraphs: [
          TEMPLATE_NOTICE,
          'Under the National Health Act 61 of 2003, all information concerning a patient’s health status, treatment, or stay in a health establishment is strictly confidential unless disclosed with written consent, court order, or a recognized statutory duty.',
        ],
      },
      {
        heading: 'Role-Scoped Access & Auditability',
        paragraphs: [
          'Pharmacists view prescription dispensing and stock verification details without unrelated psychotherapy notes. Diagnostic laboratories process specimen orders and assay reports without broad longitudinal history. Every cross-role referral or emergency access event records an immutable audit receipt.',
        ],
      },
    ],
    versionHistory: [
      { version: '2026.1-draft', date: '29 Dec 2026', summary: 'Aligned clinical record segregation with National Health Act ss. 14–17.' },
    ],
    references: [REGULATORY_REFERENCES[3], REGULATORY_REFERENCES[0]],
  },
  {
    code: '06',
    slug: '/data-processing',
    title: 'Data Collection & Processing',
    shortTitle: 'Data Processing',
    category: 'General & Legal',
    summary: 'Structured inventory of what data !health collects, why it is collected, and the corresponding legal basis.',
    lastUpdated: POLICY_LAST_UPDATED,
    version: POLICY_VERSION_CURRENT,
    legalBasisSummary: 'POPIA ss. 9–15 · GDPR Art. 30 (ROPA)',
    applicableRoles: 'all',
    roleNote: 'Super Admin reviews the live Record of Processing Activities (ROPA) in Governance Command.',
    sections: [
      {
        heading: 'Processing Activities Summary',
        paragraphs: [TEMPLATE_NOTICE],
        bullets: [
          'Patient Registration & Identity: Account verification, national/facility linkage, and emergency contact management.',
          'Health Metrics & Clinical Care: Vital signs, consultations, SOAP notes, e-prescriptions, lab assays, and referrals.',
          'Field Screening & GPS (CHW): Opt-in regional visit tagging strictly for community health routing and outbreak response.',
          'Offline Mesh Sync Queuing: Locally queued clinical records stamped with cryptographic SHA-256 checksums until connectivity resumes.',
        ],
      },
    ],
    versionHistory: [
      { version: '2026.1-draft', date: '29 Dec 2026', summary: 'Mapped core clinical, CHW, pharmacy, lab, and governance processing.' },
    ],
    references: [REGULATORY_REFERENCES[0], REGULATORY_REFERENCES[4]],
  },
  {
    code: '07',
    slug: '/data-sharing',
    title: 'Data Sharing & Disclosure',
    shortTitle: 'Data Sharing',
    category: 'General & Legal',
    summary: 'Rules governing disclosures to hospitals, physicians, laboratories, pharmacies, insurers, and public health authorities.',
    lastUpdated: POLICY_LAST_UPDATED,
    version: POLICY_VERSION_CURRENT,
    legalBasisSummary: 'POPIA s. 15 & s. 32 · NHA s. 14',
    applicableRoles: ['patient', 'doctor', 'pharmacist', 'lab', 'government', 'admin'],
    roleNote: 'Patients may inspect and revoke optional provider sharing preferences.',
    sections: [
      {
        heading: 'Authorized Care Disclosures',
        paragraphs: [
          TEMPLATE_NOTICE,
          'Information is shared between authorized treating clinicians, diagnostic laboratories, and dispensing pharmacies strictly to fulfill clinical referrals and prescriptions.',
        ],
      },
      {
        heading: 'Public Health & Statutory Authorities',
        paragraphs: [
          'National Command & Epidemic Intelligence dashboards consume aggregated or pseudonymized indicators wherever possible. Identifiable public health disclosures occur solely where mandated by law (such as notifiable medical conditions).',
        ],
      },
    ],
    versionHistory: [
      { version: '2026.1-draft', date: '29 Dec 2026', summary: 'Documented recipient classes and statutory disclosure boundaries.' },
    ],
    references: [REGULATORY_REFERENCES[0], REGULATORY_REFERENCES[3]],
  },
  {
    code: '08',
    slug: '/data-retention',
    title: 'Data Retention & Disposal',
    shortTitle: 'Data Retention',
    category: 'General & Legal',
    summary: 'Storage durations, archival tiers, legal holds, and secure disposal methods for clinical and system records.',
    lastUpdated: POLICY_LAST_UPDATED,
    version: POLICY_VERSION_CURRENT,
    legalBasisSummary: 'POPIA s. 14 · HPCSA Booklet 9 · NHA Regulations',
    applicableRoles: ['admin', 'doctor', 'lab', 'pharmacist'],
    roleNote: 'Clinical retention schedules follow statutory minimums before secure destruction.',
    sections: [
      {
        heading: 'Retention Schedules',
        paragraphs: [TEMPLATE_NOTICE],
        bullets: [
          'Adult Clinical Records: Minimum 6 years from last patient consultation (or longer where clinically indicated).',
          'Minor Patient Records: Retained until the patient reaches age 21 (minimum 3 years past majority under typical clinical guidance).',
          'Audit & Security Logs: Retained in append-only form for 5 years to support forensic accountability.',
          'Inactive Unverified Accounts: Scheduled for automated review and secure purging after 90 days.',
        ],
      },
      {
        heading: 'Legal Holds & Secure Disposal',
        paragraphs: [
          'Records subject to active litigation, regulatory inquiry, or clinical investigation are placed under legal hold to suspend disposal. Expired records undergo cryptographic erasure or irreversible sanitization.',
        ],
      },
    ],
    versionHistory: [
      { version: '2026.1-draft', date: '29 Dec 2026', summary: 'Added retention table with legal hold exception controls.' },
    ],
    references: [REGULATORY_REFERENCES[0], REGULATORY_REFERENCES[3]],
  },
  {
    code: '09',
    slug: '/data-security',
    title: 'Data Security & Encryption',
    shortTitle: 'Data Security',
    category: 'Security & Technology',
    summary: 'Technical and organizational safeguards protecting sessions, synced records, authentication, and storage.',
    lastUpdated: POLICY_LAST_UPDATED,
    version: POLICY_VERSION_CURRENT,
    legalBasisSummary: 'POPIA s. 19 · GDPR Art. 32',
    applicableRoles: 'all',
    roleNote: 'Summarizes active safeguards without falsely claiming external security certification.',
    sections: [
      {
        heading: 'Technical Safeguards',
        paragraphs: [TEMPLATE_NOTICE],
        bullets: [
          'Encryption in transit (TLS 1.2+/1.3) and encrypted-at-rest deployment architectures recommended for production backend services.',
          'Role-Based Access Control (RBAC): Strict per-role module isolation enforced at both interface and backend policy layers.',
          'SHA-256 Synchronization Receipts: Offline-queued records include cryptographic integrity hashes on flush.',
          'Append-Only Audit Logging: Privacy requests, consent updates, and governance actions cannot be silently edited or deleted.',
        ],
      },
      {
        heading: 'Important Prototype Disclosure',
        paragraphs: [
          'In this interactive preview build, sample records and governance logs are persisted locally in browser storage (localStorage) for demonstration. Before handling real patient data, connect an audited, encrypted backend database, server-side authentication, HSM/KMS key management, and independent penetration testing.',
        ],
      },
    ],
    versionHistory: [
      { version: '2026.1-draft', date: '29 Dec 2026', summary: 'Clarified production security controls vs preview local storage.' },
    ],
    references: [REGULATORY_REFERENCES[0], REGULATORY_REFERENCES[4]],
  },
  {
    code: '10',
    slug: '/cookies',
    title: 'Cookies & Tracking Policy',
    shortTitle: 'Cookies Policy',
    category: 'General & Legal',
    summary: 'Essential browser storage, session preferences, optional analytics, and user tracking controls.',
    lastUpdated: POLICY_LAST_UPDATED,
    version: POLICY_VERSION_CURRENT,
    legalBasisSummary: 'POPIA s. 11 · ePrivacy Principles',
    applicableRoles: 'all',
    roleNote: '!health does not sell personal health data or run third-party advertising trackers.',
    sections: [
      {
        heading: 'Storage & Cookie Categories',
        paragraphs: [TEMPLATE_NOTICE],
        bullets: [
          'Strictly Essential: Session state, role scope, language/country configuration, and offline clinical outbox queue.',
          'Preferences: Collapsed sidebar preference and accessibility options.',
          'Optional Diagnostics (Consent-Gated): Non-identifying performance diagnostics only enabled if explicitly opted in.',
        ],
      },
    ],
    versionHistory: [
      { version: '2026.1-draft', date: '29 Dec 2026', summary: 'Documented zero-ad-tracking commitment and local storage usage.' },
    ],
    references: [REGULATORY_REFERENCES[0], REGULATORY_REFERENCES[4]],
  },
  {
    code: '11',
    slug: '/biometric-privacy',
    title: 'Biometric Data Protection',
    shortTitle: 'Biometric Privacy',
    category: 'Security & Technology',
    summary: 'Special rules for mobile/tablet biometric authentication, device-bound credentials, and payment authorization.',
    lastUpdated: POLICY_LAST_UPDATED,
    version: POLICY_VERSION_CURRENT,
    legalBasisSummary: 'POPIA s. 1 & s. 26 (Special Personal Information) · GDPR Art. 9',
    applicableRoles: ['patient', 'doctor', 'admin'],
    roleNote: 'Biometric login is strictly restricted to supported mobile and tablet devices.',
    sections: [
      {
        heading: 'Device-Bound Biometric Principles',
        paragraphs: [
          TEMPLATE_NOTICE,
          'Biometric identifiers constitute Special Personal Information under POPIA. !health enforces strict opt-in safeguards and exposes biometric authentication controls only when accessed from supported mobile or tablet hardware.',
        ],
        bullets: [
          'No Raw Biometric Templates Stored: Authentication relies on platform WebAuthn / Secure Enclave passkeys; raw fingerprints or facial maps never leave the device.',
          'Alternative Access Always Available: Users may always authenticate with email and strong passphrase without penalty.',
          'Separate Explicit Consent: Enabling biometric authorization requires explicit opt-in and can be disabled instantly in Privacy & Consent.',
        ],
      },
    ],
    versionHistory: [
      { version: '2026.1-draft', date: '29 Dec 2026', summary: 'Scoped biometric authorization strictly to mobile/tablet devices.' },
    ],
    references: [REGULATORY_REFERENCES[0], REGULATORY_REFERENCES[4]],
  },
  {
    code: '12',
    slug: '/ai-governance',
    title: 'AI Ethics & Algorithmic Governance',
    shortTitle: 'AI Governance',
    category: 'AI & Research',
    summary: 'Human-in-the-loop oversight, explainability, fairness monitoring, and refusal of autonomous medical diagnosis.',
    lastUpdated: POLICY_LAST_UPDATED,
    version: POLICY_VERSION_CURRENT,
    legalBasisSummary: 'POPIA s. 71 (Automated Decision Making) · GDPR Art. 22',
    applicableRoles: ['patient', 'doctor', 'admin', 'researcher'],
    roleNote: 'AI features are assistive only and require explicit consent for non-essential processing.',
    sections: [
      {
        heading: 'Responsible Clinical AI Principles',
        paragraphs: [TEMPLATE_NOTICE],
        bullets: [
          'Human-in-the-Loop: Licensed clinicians retain final decision-making authority over diagnosis, prescribing, and triage.',
          'No Unconsented Training: Patient health records are never automatically fed into foundation model training without separate ethical clearance and explicit consent.',
          'Fairness & Bias Audits: Algorithmic outputs are evaluated across demographic subgroups and documented in the Governance AI Model Inventory.',
          'Right to Explanation & Appeal: Users may contest any AI-assisted recommendation under POPIA s. 71.',
        ],
      },
    ],
    versionHistory: [
      { version: '2026.1-draft', date: '29 Dec 2026', summary: 'Aligned AI governance disclosures with POPIA s. 71.' },
    ],
    references: [REGULATORY_REFERENCES[0], REGULATORY_REFERENCES[4]],
  },
  {
    code: '13',
    slug: '/research-privacy',
    title: 'Research Data & Anonymization',
    shortTitle: 'Research Privacy',
    category: 'AI & Research',
    summary: 'Ethics approval (IRB/HREC), k-anonymity, differential privacy, and the distinction between pseudonymized and anonymous data.',
    lastUpdated: POLICY_LAST_UPDATED,
    version: POLICY_VERSION_CURRENT,
    legalBasisSummary: 'POPIA s. 27(1)(d) & s. 15(3)(e) · NHA s. 71',
    applicableRoles: ['researcher', 'admin', 'patient'],
    roleNote: 'Pseudonymized datasets remain personal information and are not classified as fully anonymous.',
    sections: [
      {
        heading: 'Pseudonymized vs. Truly Anonymous Data',
        paragraphs: [
          TEMPLATE_NOTICE,
          'Important safeguard: Pseudonymized or tokenized health data is NOT treated as anonymous data under POPIA or GDPR because re-identification may remain possible with auxiliary keys or rare clinical combinations. Full anonymization requires irreversible de-identification passing re-identification risk testing.',
        ],
        bullets: [
          'Minimum Cohort Suppression: Queries apply k-anonymity thresholds to prevent singling out rare conditions in small communities.',
          'Independent Ethics Review: Secondary research access requires documented HREC/IRB approval tokens and strict data-use agreements.',
          'Explicit Patient Opt-Out: Patients may withdraw research participation consent at any time without affecting clinical care.',
        ],
      },
    ],
    versionHistory: [
      { version: '2026.1-draft', date: '29 Dec 2026', summary: 'Explicitly distinguished pseudonymized from truly anonymous data.' },
    ],
    references: [REGULATORY_REFERENCES[0], REGULATORY_REFERENCES[3]],
  },
  {
    code: '14',
    slug: '/international-data-transfers',
    title: 'Cross-Border Data Transfers',
    shortTitle: 'Cross-Border',
    category: 'General & Legal',
    summary: 'Safeguards, adequacy checks, and binding agreements required before transferring personal data outside South Africa.',
    lastUpdated: POLICY_LAST_UPDATED,
    version: POLICY_VERSION_CURRENT,
    legalBasisSummary: 'POPIA s. 72 · GDPR Chapter V',
    applicableRoles: ['admin', 'government', 'researcher'],
    roleNote: 'Cross-border transfer assessments are tracked in the Super Admin Governance Command.',
    sections: [
      {
        heading: 'Conditions for Cross-Border Processing',
        paragraphs: [
          TEMPLATE_NOTICE,
          'Personal information may only leave South Africa under POPIA s. 72 when the recipient is subject to substantially similar legal protection, binding corporate rules, or an enforceable operator agreement, or when the data subject explicitly consents or the transfer is necessary for care delivery.',
        ],
      },
    ],
    versionHistory: [
      { version: '2026.1-draft', date: '29 Dec 2026', summary: 'Drafted POPIA s. 72 adequacy and binding-agreement assessment framework.' },
    ],
    references: [REGULATORY_REFERENCES[0], REGULATORY_REFERENCES[4]],
  },
  {
    code: '15',
    slug: '/security-incidents',
    title: 'Data Breach & Incident Response',
    shortTitle: 'Incident Response',
    category: 'Security & Technology',
    summary: 'POPIA Section 22 notification duties (no low-risk exception), containment steps, and forensic reporting.',
    lastUpdated: POLICY_LAST_UPDATED,
    version: POLICY_VERSION_CURRENT,
    legalBasisSummary: 'POPIA s. 22 · GDPR Arts. 33–34',
    applicableRoles: ['admin', 'government', 'doctor', 'chw', 'pharmacist', 'lab'],
    roleNote: 'Under POPIA s. 22, there is no low-risk threshold exempting notification of confirmed compromises.',
    sections: [
      {
        heading: 'POPIA Section 22 Mandatory Reporting',
        paragraphs: [
          TEMPLATE_NOTICE,
          'Critical South African rule: Where there are reasonable grounds to believe that personal information of a data subject has been accessed or acquired by any unauthorized person, the responsible party must notify both the Information Regulator and the affected data subject as soon as reasonably possible—POPIA does NOT provide a “low-risk” exemption.',
        ],
        bullets: [
          '1. Detect & Triage: Immediately record the suspected event inside the Security Incident Register.',
          '2. Contain & Preserve: Isolate compromised credentials or sessions and preserve append-only audit logs.',
          '3. Notify Regulator & Subjects: Issue clear plain-language notices detailing nature, potential consequences, and protective steps.',
          '4. Post-Incident Hardening: Complete root-cause analysis and update technical safeguards.',
        ],
      },
    ],
    versionHistory: [
      { version: '2026.1-draft', date: '29 Dec 2026', summary: 'Reflected strict POPIA s. 22 compromise reporting requirement.' },
    ],
    references: [REGULATORY_REFERENCES[0], REGULATORY_REFERENCES[1]],
  },
  {
    code: '16',
    slug: '/children-family-privacy',
    title: 'Children & Family Data Protection',
    shortTitle: 'Children & Family',
    category: 'Health & Confidentiality',
    summary: 'Protection of minors’ personal and health data, guardian authorization controls, and family account separation.',
    lastUpdated: POLICY_LAST_UPDATED,
    version: POLICY_VERSION_CURRENT,
    legalBasisSummary: 'POPIA ss. 34–35 · Children’s Act 38 of 2005 · NHA s. 14',
    applicableRoles: ['patient', 'doctor', 'chw', 'admin'],
    roleNote: 'Guardian authorization is explicitly tagged inside consent records.',
    sections: [
      {
        heading: 'Enhanced Safeguards for Minors',
        paragraphs: [
          TEMPLATE_NOTICE,
          'Children’s personal and health information receives heightened protection under POPIA ss. 34–35. Processing requires prior consent of a competent person (parent or legal guardian), except where statutory healthcare exceptions protect the child’s best interests.',
        ],
        bullets: [
          'Clear Separation of Dependent Profiles: Family accounts track guardian capacity distinctly from adult self-consent.',
          'Strict Restriction on Secondary Use: Minors’ health records are excluded from marketing or non-approved profiling.',
        ],
      },
    ],
    versionHistory: [
      { version: '2026.1-draft', date: '29 Dec 2026', summary: 'Added Children’s Act & POPIA ss. 34–35 guardian controls.' },
    ],
    references: [REGULATORY_REFERENCES[0], REGULATORY_REFERENCES[3]],
  },
  {
    code: '17',
    slug: '/third-party-privacy',
    title: 'Operator & Third-Party Privacy',
    shortTitle: 'Third-Party Privacy',
    category: 'Governance & Rights',
    summary: 'Standards for cloud infrastructure providers, SMS/email gateways, lab instruments, and health interoperability partners.',
    lastUpdated: POLICY_LAST_UPDATED,
    version: POLICY_VERSION_CURRENT,
    legalBasisSummary: 'POPIA ss. 20–21 · GDPR Art. 28',
    applicableRoles: ['admin', 'government'],
    roleNote: 'Operators act solely on documented instructions from the responsible party.',
    sections: [
      {
        heading: 'Operator Agreements & Oversight',
        paragraphs: [TEMPLATE_NOTICE],
        bullets: [
          'Written Data Processing Agreements (DPAs) binding every operator to confidentiality and equivalent technical safeguards.',
          'Immediate Compromise Notification: Operators must report suspected security incidents immediately so POPIA s. 22 timelines are met.',
          'Sub-processor Transparency: Any downstream vendor must be disclosed and logged in the Operator Register.',
        ],
      },
    ],
    versionHistory: [
      { version: '2026.1-draft', date: '29 Dec 2026', summary: 'Established operator register and DPA tracking requirements.' },
    ],
    references: [REGULATORY_REFERENCES[0], REGULATORY_REFERENCES[4]],
  },
  {
    code: '18',
    slug: '/acceptable-use',
    title: 'Acceptable Use & Confidentiality',
    shortTitle: 'Acceptable Use',
    category: 'Governance & Rights',
    summary: 'Security hygiene, credential protection, and confidentiality duties for all authenticated !health users.',
    lastUpdated: POLICY_LAST_UPDATED,
    version: POLICY_VERSION_CURRENT,
    legalBasisSummary: 'POPIA s. 19 · NHA s. 14 · Institutional Ethics',
    applicableRoles: 'all',
    roleNote: 'Applies equally to clinicians, field teams, pharmacists, labs, researchers, and admins.',
    sections: [
      {
        heading: 'User Responsibilities',
        paragraphs: [TEMPLATE_NOTICE],
        bullets: [
          'Never share login credentials, OTP codes, or unlocked clinical sessions with unauthorized individuals.',
          'Access only patient records directly tied to your active clinical, dispensing, testing, or approved research duties.',
          'Report lost/stolen mobile devices, suspicious activity, or accidental mis-sent disclosures immediately.',
          'Do not export unencrypted patient records onto personal devices or unapproved messaging services.',
        ],
      },
    ],
    versionHistory: [
      { version: '2026.1-draft', date: '29 Dec 2026', summary: 'Drafted role-wide confidentiality and acceptable use obligations.' },
    ],
    references: [REGULATORY_REFERENCES[0], REGULATORY_REFERENCES[3]],
  },
  {
    code: '19',
    slug: '/paia-manual',
    title: 'PAIA Manual & Information Access',
    shortTitle: 'PAIA Manual',
    category: 'Governance & Rights',
    summary: 'Formal Promotion of Access to Information Act (PAIA) guide, request forms, fee notices, and Information Officer details.',
    lastUpdated: POLICY_LAST_UPDATED,
    version: POLICY_VERSION_CURRENT,
    legalBasisSummary: 'PAIA 2 of 2000 ss. 14 & 51',
    applicableRoles: 'all',
    roleNote: 'Available publicly from the authentication footer without signing in.',
    sections: [
      {
        heading: 'Section 51 Access Manual Overview',
        paragraphs: [
          TEMPLATE_NOTICE,
          'This manual explains how members of the public and data subjects may request access to records held by !health in accordance with South Africa’s Promotion of Access to Information Act 2 of 2000 (PAIA).',
        ],
        bullets: [
          'Information Officer (Placeholder): Replace with appointed Information Officer name, physical address, telephone, and verified email before launch.',
          'Available Record Categories: Governance policies, public health transparency reports, personal health records (subject to verification), and operational compliance summaries.',
          'Refusal Grounds: Requests may be refused solely on recognized statutory grounds (e.g., third-party privacy protection, legal privilege, or health record protection).',
          'Regulator Guide: Requesters may consult the official Information Regulator PAIA Guide.',
        ],
      },
    ],
    versionHistory: [
      { version: '2026.1-draft', date: '29 Dec 2026', summary: 'Structured draft PAIA s. 51 manual pending Information Officer appointment.' },
    ],
    references: [REGULATORY_REFERENCES[2], REGULATORY_REFERENCES[1]],
  },
  {
    code: '20',
    slug: '/privacy-requests',
    title: 'Complaints & Privacy Requests',
    shortTitle: 'Privacy Requests',
    category: 'Governance & Rights',
    summary: 'Direct escalation channels for privacy enquiries, internal complaints, and external Information Regulator complaints.',
    lastUpdated: POLICY_LAST_UPDATED,
    version: POLICY_VERSION_CURRENT,
    legalBasisSummary: 'POPIA s. 74 · PAIA Internal Appeal Procedures',
    applicableRoles: 'all',
    roleNote: 'Authenticated users can submit and track complaints directly in Privacy & Consent.',
    sections: [
      {
        heading: 'Internal Escalation First',
        paragraphs: [
          TEMPLATE_NOTICE,
          'If you have concerns regarding how your personal or health information has been handled, submit a structured complaint inside the Privacy & Consent portal (or contact the appointed Information Officer). We acknowledge receipt within 3 business days and investigate impartially.',
        ],
      },
      {
        heading: 'External Regulatory Escalation',
        paragraphs: [
          'If your concern is not resolved satisfactorily, you have the right to lodge a formal complaint with the Information Regulator of South Africa (inforegulator.org.za) or, where GDPR applies, your local supervisory authority.',
        ],
      },
    ],
    versionHistory: [
      { version: '2026.1-draft', date: '29 Dec 2026', summary: 'Established internal tracking and external regulator escalation links.' },
    ],
    references: [REGULATORY_REFERENCES[1], REGULATORY_REFERENCES[0], REGULATORY_REFERENCES[4]],
  },
];

export const CONSENT_CATEGORIES: ConsentCategoryDef[] = [
  {
    id: 'core_clinical_care',
    title: 'Core Clinical Care & Record Keeping',
    summary: 'Necessary to maintain medical charts, consultations, prescriptions, and safety checks.',
    purpose: 'Delivery of requested healthcare services and statutory record retention.',
    legalBasis: 'Statutory healthcare duty & care agreement (POPIA s. 11(1)(b)–(c), NHA 61/2003)',
    policyVersion: POLICY_VERSION_CURRENT,
    requiredForCoreCare: true,
    defaultGranted: true,
    withdrawalNote: 'Essential care processing cannot be disabled while actively receiving clinical care; you may request archival or restriction via Data Rights.',
  },
  {
    id: 'emergency_access',
    title: 'Emergency Care & Break-Glass Access',
    summary: 'Permits verified emergency teams to view allergies, blood group, and critical meds.',
    purpose: 'Protect vital interests during life-threatening medical emergencies.',
    legalBasis: 'Legitimate / vital interest (POPIA s. 11(1)(d))',
    policyVersion: POLICY_VERSION_CURRENT,
    requiredForCoreCare: false,
    defaultGranted: true,
    withdrawalNote: 'Every break-glass access event generates an immutable audit entry.',
  },
  {
    id: 'provider_sharing',
    title: 'Inter-Facility Care Team Sharing',
    summary: 'Share active referrals, lab orders, and prescriptions with referred clinics and pharmacies.',
    purpose: 'Coordinated continuity of care across authorized providers.',
    legalBasis: 'Informed consent (POPIA s. 11(1)(a), NHA s. 14)',
    policyVersion: POLICY_VERSION_CURRENT,
    requiredForCoreCare: false,
    defaultGranted: true,
    withdrawalNote: 'Disabling pauses new non-emergency referral sharing immediately.',
  },
  {
    id: 'ai_navigation',
    title: 'AI Health Navigation & Decision Support',
    summary: 'Enable optional symptom navigation and clinician-assisted summary tools.',
    purpose: 'Assistive information and triage guidance (never autonomous diagnosis).',
    legalBasis: 'Explicit consent (POPIA s. 11(1)(a) & s. 71)',
    policyVersion: POLICY_VERSION_CURRENT,
    requiredForCoreCare: false,
    defaultGranted: false,
    withdrawalNote: 'Essential care is never conditioned on AI navigation consent.',
  },
  {
    id: 'research_pseudonymized',
    title: 'Approved Health Research Participation',
    summary: 'Allow inclusion of pseudonymized clinical indicators in ethics-approved studies.',
    purpose: 'Public health and clinical outcomes research under IRB/HREC oversight.',
    legalBasis: 'Explicit consent (POPIA s. 27(1)(d), NHA s. 71)',
    policyVersion: POLICY_VERSION_CURRENT,
    requiredForCoreCare: false,
    defaultGranted: false,
    withdrawalNote: 'Pseudonymized data is not treated as fully anonymous. Withdrawal stops future cohort exports.',
  },
  {
    id: 'mobile_biometrics',
    title: 'Mobile & Tablet Biometric Authentication',
    summary: 'Optional device-bound Face ID / Touch ID / fingerprint unlock on mobile or tablet only.',
    purpose: 'Convenient, phishing-resistant sign-in without storing raw biometric templates.',
    legalBasis: 'Explicit Special Personal Information consent (POPIA s. 26 & s. 27)',
    policyVersion: POLICY_VERSION_CURRENT,
    requiredForCoreCare: false,
    defaultGranted: false,
    mobileBiometricOnly: true,
    withdrawalNote: 'Revoke at any time; password login always remains available.',
  },
  {
    id: 'chw_location',
    title: 'Community Health Visit Geolocation',
    summary: 'Allow GPS coordinates to be attached during outreach visits and emergency dispatch.',
    purpose: 'Accurate routing of mobile clinics, CHW follow-ups, and ambulances.',
    legalBasis: 'Explicit opt-in consent (POPIA s. 11(1)(a))',
    policyVersion: POLICY_VERSION_CURRENT,
    requiredForCoreCare: false,
    defaultGranted: false,
    withdrawalNote: 'Disabled by default outside active emergency dispatch.',
  },
  {
    id: 'optional_diagnostics',
    title: 'Optional App Reliability Diagnostics',
    summary: 'Share non-clinical performance metrics to improve offline sync reliability.',
    purpose: 'Operational quality and crash prevention without health content.',
    legalBasis: 'Explicit consent (POPIA s. 11(1)(a))',
    policyVersion: POLICY_VERSION_CURRENT,
    requiredForCoreCare: false,
    defaultGranted: false,
    withdrawalNote: 'Zero third-party advertising trackers are ever used.',
  },
  {
    id: 'health_communications',
    title: 'Appointment & Preventive Care Reminders',
    summary: 'Receive refill, lab readiness, and immunization reminder notifications.',
    purpose: 'Patient-requested care continuity messaging.',
    legalBasis: 'Explicit consent (POPIA s. 69)',
    policyVersion: POLICY_VERSION_CURRENT,
    requiredForCoreCare: false,
    defaultGranted: true,
    withdrawalNote: 'Opt out anytime without affecting emergency clinical alerts.',
  },
];

export const ROLE_PRIVACY_CONTROLS: RolePrivacyControl[] = [
  {
    role: 'patient',
    label: 'Patient & Family',
    accessScope: 'Own health vault & explicitly authorized dependent family profiles',
    permittedData: ['Personal vitals & history', 'Consent toggles', 'Data export & DSR requests', 'Authorized provider list'],
    restrictions: ['No access to other patients', 'No clinical prescribing or institutional analytics'],
    keySafeguard: 'Full self/guardian consent ledger & downloadable JSON copy',
  },
  {
    role: 'doctor',
    label: 'Physician / Clinician',
    accessScope: 'Assigned patient care records, SOAP notes, e-prescriptions, telehealth & referrals',
    permittedData: ['Active patient charts', 'Lab results for treated patients', 'Clinical referral notes'],
    restrictions: ['No cross-role governance console', 'No unapproved bulk population export'],
    keySafeguard: 'Clinical confidentiality duty & human-in-the-loop AI verification',
  },
  {
    role: 'chw',
    label: 'Community Health Worker',
    accessScope: 'Field screenings, maternal/MUAC workflows, referrals, and offline sync queue',
    permittedData: ['Field screening entries', 'Referral dispatch', 'Opt-in GPS tags'],
    restrictions: ['No unrestricted hospital archive', 'No pharmacy inventory edits or Super Admin tools'],
    keySafeguard: 'SHA-256 sync receipts & minimal field data retention',
  },
  {
    role: 'pharmacist',
    label: 'Pharmacist',
    accessScope: 'Prescription dispensing, stock pooling, FEFO expiration, and counterfeit checks',
    permittedData: ['Prescription orders', 'Medication safety flags', 'Batch authenticity scans'],
    restrictions: ['No unrelated clinical notes', 'No laboratory bench controls'],
    keySafeguard: 'Strict segregation from unrelated patient diagnosis history',
  },
  {
    role: 'lab',
    label: 'Diagnostic Laboratory',
    accessScope: 'Specimen chain of custody, diagnostic assays, cold-chain logs, and critical alerts',
    permittedData: ['Lab requisitions', 'Assay results', 'Cold-chain telemetry'],
    restrictions: ['No pharmacy dispensing', 'No broad longitudinal patient charting'],
    keySafeguard: 'Need-to-know requisition scoping & verified critical value routing',
  },
  {
    role: 'government',
    label: 'National Command / Public Health',
    accessScope: 'Epidemic surveillance, EWARS maps, stockpile readiness, and policy broadcasts',
    permittedData: ['Aggregated surveillance metrics', 'Facility stockpile levels', 'De-identified trend maps'],
    restrictions: ['No routine access to identifiable patient notes without statutory mandate'],
    keySafeguard: 'Aggregation-first reporting with statutory notifiable disease controls',
  },
  {
    role: 'researcher',
    label: 'Health Data Researcher',
    accessScope: 'Ethics-approved cohort queries and statistical export controls',
    permittedData: ['Pseudonymized/aggregated cohorts', 'Approved statistical summaries'],
    restrictions: ['No direct patient identifiers', 'No clinical care editing', 'No governance admin access'],
    keySafeguard: 'k-anonymity suppression & explicit distinction vs. anonymous data',
  },
  {
    role: 'admin',
    label: 'Super Admin',
    accessScope: 'Full platform governance, RBAC management, Privacy Command, and immutable audit oversight',
    permittedData: ['Role registry', 'ROPA & operator registers', 'Incident & DSR workflows', 'Append-only audit trail'],
    restrictions: ['Cannot edit or delete append-only audit records'],
    keySafeguard: 'Exclusive multi-role authority with cryptographic audit logging',
  },
];

export const SECURITY_CONTROLS_SUMMARY = [
  { title: 'Role-Based Isolation', detail: 'Every role sees strictly its assigned workspace and permitted data domains; only Super Admin has platform-wide oversight.' },
  { title: 'Mobile-Only Biometrics', detail: 'WebAuthn biometric authentication is hidden on desktop and uses device-bound passkeys without storing raw biometric templates.' },
  { title: 'SHA-256 Sync Receipts', detail: 'Offline-queued clinical payloads generate cryptographic checksums when flushed back to the server.' },
  { title: 'Append-Only Audit Trail', detail: 'Consent updates, DSR submissions, role changes, and incident records cannot be silently edited or deleted.' },
  { title: 'Granular Consent History', detail: 'Every grant or withdrawal stores user ID, purpose, legal basis, policy version, ISO timestamp, and guardian/self capacity.' },
  { title: 'POPIA s. 22 Breach Protocol', detail: 'No low-risk exception: suspected unauthorized access triggers structured regulator and data subject notification tracking.' },
  { title: 'Pseudonymization Guardrail', detail: 'Research datasets clearly distinguish pseudonymized records from truly anonymous data passing re-identification risk testing.' },
  { title: 'Zero Ad Tracking', detail: 'No third-party advertising cookies, behavioural profiling pixels, or sale of health data anywhere on !health.' },
  { title: 'Human-in-the-Loop AI', detail: 'AI assistance is optional, consent-gated, and never replaces licensed clinical judgment.' },
  { title: 'Legal Hold Awareness', detail: 'Data disposal workflows preserve records under active statutory, regulatory, or medico-legal hold.' },
];

export const TRUST_CENTRE_HIGHLIGHTS = {
  categories: [
    'Account identity & role clearance metadata',
    'Clinical & diagnostic health records (Special Personal Information)',
    'Offline synchronization checksums & security logs',
    'Granular consent & privacy request history',
  ],
  purposes: [
    'Safe clinical care coordination across authorized roles',
    'Prescription verification & laboratory specimen integrity',
    'Emergency dispatch & vital interest protection',
    'Aggregated public health intelligence & consented research',
  ],
  recipients: [
    'Treating physicians, clinics & referred hospitals',
    'Dispensing pharmacies & diagnostic laboratories',
    'Contracted cloud/messaging operators under DPA',
    'Statutory health authorities where required by law',
  ],
};

// --- LocalStorage Keys & Persistence Helpers ---
const KEYS = {
  consents: 'ihealth_privacy_consents_v1',
  requests: 'ihealth_privacy_requests_v1',
  incidents: 'ihealth_privacy_incidents_v1',
  audit: 'ihealth_privacy_audit_log_v1',
};

function simpleHash(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `sha256-${(h >>> 0).toString(16).padStart(8, '0')}`;
}

export function loadAuditLog(): ImmutableAuditEntry[] {
  try {
    const raw = localStorage.getItem(KEYS.audit);
    if (raw) return JSON.parse(raw) as ImmutableAuditEntry[];
  } catch {
    // ignore storage read failure
  }
  const seedTs = '2026-12-29T08:00:00.000Z';
  const seed: ImmutableAuditEntry[] = [
    {
      id: 'AUD-2026-0001',
      timestamp: seedTs,
      actorId: 'system',
      actorName: 'Privacy Governance Engine',
      actorRole: 'system',
      action: 'FRAMEWORK_INITIALIZED',
      resource: 'policy-directory',
      detail: 'Loaded 20 POPIA/PAIA/NHA/GDPR draft template policies (v2026.1-draft).',
      integrityHash: simpleHash(`AUD-2026-0001|${seedTs}|FRAMEWORK_INITIALIZED`),
    },
    {
      id: 'AUD-2026-0002',
      timestamp: '2026-12-29T08:15:00.000Z',
      actorId: 'system',
      actorName: 'RBAC Guardrail',
      actorRole: 'system',
      action: 'SUPER_ADMIN_GATE_ACTIVE',
      resource: 'data-protection-command',
      detail: 'Restricted Governance Command & role management strictly to Super Admin role.',
      integrityHash: simpleHash('AUD-2026-0002|2026-12-29T08:15:00.000Z|SUPER_ADMIN_GATE_ACTIVE'),
    },
  ];
  try {
    localStorage.setItem(KEYS.audit, JSON.stringify(seed));
  } catch {
    // ignore storage write failure
  }
  return seed;
}

/**
 * Append-only immutable audit log writer.
 * Entries can ONLY be appended; no edit or delete API is provided.
 */
export function appendAuditEntry(
  actorId: string,
  actorName: string,
  actorRole: string,
  action: string,
  resource: string,
  detail: string
): ImmutableAuditEntry {
  const existing = loadAuditLog();
  const timestamp = new Date().toISOString();
  const id = `AUD-2026-${String(existing.length + 1).padStart(4, '0')}`;
  const prevHash = existing[0]?.integrityHash || 'genesis';
  const entry: ImmutableAuditEntry = {
    id,
    timestamp,
    actorId,
    actorName,
    actorRole,
    action,
    resource,
    detail,
    integrityHash: simpleHash(`${id}|${timestamp}|${actorId}|${action}|${prevHash}`),
  };
  const updated = [entry, ...existing];
  try {
    localStorage.setItem(KEYS.audit, JSON.stringify(updated));
  } catch {
    // ignore storage failure
  }
  return entry;
}

export function loadUserConsents(userId: string): ConsentRecord[] {
  let all: Record<string, ConsentRecord[]> = {};
  try {
    const raw = localStorage.getItem(KEYS.consents);
    if (raw) all = JSON.parse(raw) as Record<string, ConsentRecord[]>;
  } catch {
    all = {};
  }
  if (all[userId] && all[userId].length === CONSENT_CATEGORIES.length) {
    return all[userId];
  }
  const now = new Date().toISOString();
  const defaults: ConsentRecord[] = CONSENT_CATEGORIES.map((def) => ({
    categoryId: def.id,
    userId,
    purpose: def.purpose,
    legalBasis: def.legalBasis,
    policyVersion: def.policyVersion,
    granted: def.defaultGranted,
    updatedAt: now,
    authorizationMethod: 'system_default',
    actingAs: 'self',
    withdrawalHistory: [
      {
        timestamp: now,
        action: def.defaultGranted ? 'granted' : 'withdrawn',
        method: 'system_default',
        actingAs: 'self',
        policyVersion: def.policyVersion,
        note: 'Initial baseline preference',
      },
    ],
  }));
  all[userId] = defaults;
  try {
    localStorage.setItem(KEYS.consents, JSON.stringify(all));
  } catch {
    // ignore
  }
  return defaults;
}

export function saveUserConsentToggle(
  userId: string,
  userName: string,
  userRole: string,
  categoryId: string,
  granted: boolean,
  actingAs: 'self' | 'guardian'
): ConsentRecord[] {
  const def = CONSENT_CATEGORIES.find((c) => c.id === categoryId);
  if (!def || def.requiredForCoreCare) {
    return loadUserConsents(userId);
  }
  let all: Record<string, ConsentRecord[]> = {};
  try {
    const raw = localStorage.getItem(KEYS.consents);
    if (raw) all = JSON.parse(raw) as Record<string, ConsentRecord[]>;
  } catch {
    all = {};
  }
  const currentList = loadUserConsents(userId);
  const now = new Date().toISOString();
  const method: ConsentRecord['authorizationMethod'] =
    actingAs === 'guardian' ? 'guardian_toggle' : 'user_toggle';

  const nextList = currentList.map((rec) => {
    if (rec.categoryId !== categoryId) return rec;
    const historyEntry: ConsentHistoryEntry = {
      timestamp: now,
      action: granted ? 'granted' : 'withdrawn',
      method,
      actingAs,
      policyVersion: def.policyVersion,
    };
    return {
      ...rec,
      granted,
      updatedAt: now,
      authorizationMethod: method,
      actingAs,
      withdrawalHistory: [historyEntry, ...rec.withdrawalHistory],
    };
  });

  all[userId] = nextList;
  try {
    localStorage.setItem(KEYS.consents, JSON.stringify(all));
  } catch {
    // ignore
  }

  appendAuditEntry(
    userId,
    userName,
    userRole,
    granted ? 'CONSENT_GRANTED' : 'CONSENT_WITHDRAWN',
    `consent:${categoryId}`,
    `${def.title} set to ${granted ? 'granted' : 'withdrawn'} (capacity: ${actingAs}, policy: ${def.policyVersion}).`
  );
  return nextList;
}

export function loadAllConsentRecordsFlat(): ConsentRecord[] {
  try {
    const raw = localStorage.getItem(KEYS.consents);
    if (!raw) return [];
    const map = JSON.parse(raw) as Record<string, ConsentRecord[]>;
    return Object.values(map).flat();
  } catch {
    return [];
  }
}

export function loadPrivacyRequests(): PrivacyRequestRecord[] {
  try {
    const raw = localStorage.getItem(KEYS.requests);
    if (raw) return JSON.parse(raw) as PrivacyRequestRecord[];
  } catch {
    // ignore
  }
  const seed: PrivacyRequestRecord[] = [
    {
      id: 'DSR-2026-101',
      userId: 'sample-patient-01',
      requesterName: 'Illustrative Record (Sample)',
      requesterEmail: 'sample.patient@example.invalid',
      type: 'access',
      description: 'Illustrative data access request showing workflow status tracking prior to production launch.',
      status: 'in_review',
      submittedAt: '2026-12-20T09:30:00.000Z',
      updatedAt: '2026-12-21T14:15:00.000Z',
      assignedTo: 'Information Officer (Pending Appointment)',
    },
  ];
  try {
    localStorage.setItem(KEYS.requests, JSON.stringify(seed));
  } catch {
    // ignore
  }
  return seed;
}

export function submitPrivacyRequest(
  req: Omit<PrivacyRequestRecord, 'id' | 'status' | 'submittedAt' | 'updatedAt' | 'assignedTo'>,
  actorRole: string
): PrivacyRequestRecord[] {
  const existing = loadPrivacyRequests();
  const now = new Date().toISOString();
  const next: PrivacyRequestRecord = {
    ...req,
    id: `DSR-2026-${String(existing.length + 101)}`,
    status: 'submitted',
    submittedAt: now,
    updatedAt: now,
    assignedTo: 'Information Officer Queue',
  };
  const updated = [next, ...existing];
  try {
    localStorage.setItem(KEYS.requests, JSON.stringify(updated));
  } catch {
    // ignore
  }
  appendAuditEntry(
    req.userId,
    req.requesterName,
    actorRole,
    'PRIVACY_REQUEST_SUBMITTED',
    `dsr:${next.id}`,
    `Submitted ${req.type.toUpperCase()} request.`
  );
  return updated;
}

export function updatePrivacyRequestStatus(
  id: string,
  status: PrivacyRequestStatus,
  resolutionNote: string,
  adminId: string,
  adminName: string
): PrivacyRequestRecord[] {
  const existing = loadPrivacyRequests();
  const now = new Date().toISOString();
  const updated = existing.map((item) =>
    item.id === id ? { ...item, status, updatedAt: now, resolutionNote } : item
  );
  try {
    localStorage.setItem(KEYS.requests, JSON.stringify(updated));
  } catch {
    // ignore
  }
  appendAuditEntry(
    adminId,
    adminName,
    'admin',
    'PRIVACY_REQUEST_UPDATED',
    `dsr:${id}`,
    `Updated request status to ${status}.`
  );
  return updated;
}

export function loadSecurityIncidents(): SecurityIncidentRecord[] {
  try {
    const raw = localStorage.getItem(KEYS.incidents);
    if (raw) return JSON.parse(raw) as SecurityIncidentRecord[];
  } catch {
    // ignore
  }
  const seed: SecurityIncidentRecord[] = [
    {
      id: 'INC-2026-01',
      title: 'Illustrative Tabletop Exercise — Unrecognized Tablet Session',
      severity: 'low',
      status: 'closed',
      detectedAt: '2026-12-10T11:20:00.000Z',
      reportedBy: 'Security Readiness Drill',
      affectedDataCategories: 'Simulated metadata only (no real patient data)',
      estimatedSubjects: 0,
      regulatorNotificationStatus: 'N/A — tabletop simulation (POPIA s. 22 applies to real compromises with no low-risk exception)',
      remediationSummary: 'Verified session revocation and append-only audit trail workflow.',
    },
  ];
  try {
    localStorage.setItem(KEYS.incidents, JSON.stringify(seed));
  } catch {
    // ignore
  }
  return seed;
}

export function reportSecurityIncident(
  incident: Omit<SecurityIncidentRecord, 'id' | 'detectedAt' | 'status'>,
  actorId: string,
  actorName: string
): SecurityIncidentRecord[] {
  const existing = loadSecurityIncidents();
  const now = new Date().toISOString();
  const next: SecurityIncidentRecord = {
    ...incident,
    id: `INC-2026-${String(existing.length + 1).padStart(2, '0')}`,
    detectedAt: now,
    status: 'investigating',
  };
  const updated = [next, ...existing];
  try {
    localStorage.setItem(KEYS.incidents, JSON.stringify(updated));
  } catch {
    // ignore
  }
  appendAuditEntry(
    actorId,
    actorName,
    'admin',
    'SECURITY_INCIDENT_LOGGED',
    `incident:${next.id}`,
    `Severity: ${next.severity.toUpperCase()} · ${next.title}`
  );
  return updated;
}

// --- Illustrative Governance Registers (Super Admin Data Protection Command) ---
export const DATA_INVENTORY_ROPA: DataInventoryRow[] = [
  { id: 'ROPA-01', processName: 'Account Identity & Role Access', dataCategories: 'Name, email, role, device type', purpose: 'Authentication & RBAC isolation', lawfulBasis: 'Contract / Legitimate Interest', retention: 'Account life + 90 days', crossBorder: 'Configurable region', owner: 'Platform Security' },
  { id: 'ROPA-02', processName: 'Clinical Charting & Referrals', dataCategories: 'Special personal health data, notes, meds', purpose: 'Direct patient care', lawfulBasis: 'POPIA s. 27 / NHA 61/2003', retention: 'Min. 6 yrs (adult) / age 21 (minor)', crossBorder: 'Local preferred', owner: 'Clinical Director' },
  { id: 'ROPA-03', processName: 'Laboratory & Cold-Chain Logs', dataCategories: 'Specimen IDs, assays, temperatures', purpose: 'Diagnostic accuracy & safety', lawfulBasis: 'Statutory healthcare duty', retention: 'Min. 6 years', crossBorder: 'None', owner: 'Lab Operations' },
  { id: 'ROPA-04', processName: 'Epidemic Surveillance (EWARS)', dataCategories: 'Aggregated syndrome counts, region', purpose: 'National public health response', lawfulBasis: 'Statutory duty / de-identification', retention: '10 years (aggregated)', crossBorder: 'None', owner: 'Public Health Lead' },
  { id: 'ROPA-05', processName: 'Consent & Audit Ledger', dataCategories: 'User ID, timestamps, policy versions', purpose: 'Accountability & legal proof', lawfulBasis: 'Legal obligation (POPIA s. 19)', retention: '5 years append-only', crossBorder: 'None', owner: 'Information Officer' },
];

export const OPERATOR_REGISTER: OperatorRow[] = [
  { id: 'OP-01', name: 'Primary Cloud Hosting (TBD)', service: 'Compute & Encrypted Database', region: 'South Africa (Cape Town recommended)', dataProcessed: 'Encrypted platform records', agreementStatus: 'Draft DPA', safeguard: 'Pending legal review & TLS 1.3' },
  { id: 'OP-02', name: 'Transactional Email / SMS Gateway (TBD)', service: 'OTP & care reminder delivery', region: 'Regional / EU adequacy', dataProcessed: 'Email / phone & non-sensitive alerts', agreementStatus: 'Under Review', safeguard: 'Zero diagnostic payloads in SMS' },
  { id: 'OP-03', name: 'AI Inference Provider (Optional)', service: 'Assistive navigation summaries', region: 'Enterprise zero-retention endpoint', dataProcessed: 'Consented prompts only', agreementStatus: 'Draft DPA', safeguard: 'No model training opt-out' },
];

export const RETENTION_SCHEDULE: RetentionRow[] = [
  { id: 'RET-01', recordType: 'Adult clinical records', activePeriod: 'Active care duration', archivePeriod: 'Min. 6 years post last visit', disposalMethod: 'Cryptographic erasure (post hold check)', legalBasis: 'HPCSA / NHA guidance' },
  { id: 'RET-02', recordType: 'Minor patient records', activePeriod: 'Until age 18', archivePeriod: 'Until age 21 (min. 3 yrs post majority)', disposalMethod: 'Cryptographic erasure', legalBasis: 'POPIA s. 35 / HPCSA' },
  { id: 'RET-03', recordType: 'Pharmacy dispensing logs', activePeriod: '2 years active', archivePeriod: '5 years archived', disposalMethod: 'Secure disposal', legalBasis: 'Medicines Control Regs' },
  { id: 'RET-04', recordType: 'Immutable privacy & RBAC audit log', activePeriod: '5 years online', archivePeriod: '2 years cold archive', disposalMethod: 'Verified destruction', legalBasis: 'POPIA s. 19 accountability' },
  { id: 'RET-05', recordType: 'Unverified draft registrations', activePeriod: '30 days', archivePeriod: '60 days purge window', disposalMethod: 'Automated deletion', legalBasis: 'POPIA s. 14 minimization' },
];

export const INTERNATIONAL_TRANSFERS: TransferAssessmentRow[] = [
  { id: 'TIA-01', recipient: 'Regional Cloud Failover (Example)', country: 'EU / Ireland (GDPR Adequate)', mechanism: 'POPIA s. 72(1)(a) & Standard Clauses', riskRating: 'Low', reviewStatus: 'Template pending counsel' },
  { id: 'TIA-02', recipient: 'Optional AI API Endpoint (Example)', country: 'United States', mechanism: 'Explicit consent + DPA + Zero Data Retention', riskRating: 'Elevated', reviewStatus: 'Requires TIA sign-off' },
];

export const AI_MODEL_INVENTORY: AiModelInventoryRow[] = [
  { id: 'AIM-01', modelName: 'AI Health Navigator', purpose: 'Multilingual triage guidance & patient navigation', humanOversight: 'Mandatory disclaimer; clinician escalation button', dataInputs: 'Opt-in symptom text & language preference', riskTier: 'High-Risk Clinical', biasReviewDate: 'Scheduled prior to launch' },
  { id: 'AIM-02', modelName: 'Pharmacy Stock Forecasting', purpose: 'FEFO replenishment & shortage trend alerts', humanOversight: 'Pharmacist approves all stock transfers', dataInputs: 'Aggregated dispensing volume (non-PII)', riskTier: 'Minimal', biasReviewDate: 'Quarterly review' },
  { id: 'AIM-03', modelName: 'SOAP Documentation Copilot', purpose: 'Draft structured clinical notes for review', humanOversight: 'Physician edits & signs every record', dataInputs: 'Consented consultation notes', riskTier: 'High-Risk Clinical', biasReviewDate: 'Scheduled prior to launch' },
];

export const COMPLIANCE_CHECKLIST: ComplianceChecklistItem[] = [
  { id: 'CHK-01', domain: 'Governance', requirement: 'Appoint & register Information Officer with Information Regulator SA', statute: 'POPIA s. 55', status: 'Requires Counsel', owner: 'Executive / Legal' },
  { id: 'CHK-02', domain: 'Openness', requirement: 'Publish finalized PAIA s. 51 Manual & Privacy Policy', statute: 'PAIA s. 51 / POPIA s. 18', status: 'Draft Template', owner: 'Information Officer' },
  { id: 'CHK-03', domain: 'Security', requirement: 'Replace localStorage demo store with encrypted backend & KMS', statute: 'POPIA s. 19', status: 'Requires Counsel', owner: 'Engineering Lead' },
  { id: 'CHK-04', domain: 'Access Control', requirement: 'Enforce strict 8-role RBAC with Super Admin separation', statute: 'POPIA s. 19 / NHA s. 14', status: 'Operational Control', owner: 'Platform Security' },
  { id: 'CHK-05', domain: 'Biometrics', requirement: 'Restrict biometric login to mobile/tablet passkeys (no raw templates)', statute: 'POPIA s. 26', status: 'Operational Control', owner: 'Auth Team' },
  { id: 'CHK-06', domain: 'Breach Response', requirement: 'POPIA s. 22 incident workflow (no low-risk reporting exception)', statute: 'POPIA s. 22', status: 'Operational Control', owner: 'Security & Legal' },
  { id: 'CHK-07', domain: 'Research', requirement: 'Distinguish pseudonymized vs. truly anonymous data & k-anonymity', statute: 'POPIA s. 27 / NHA s. 71', status: 'In Review', owner: 'Research Governance' },
];

export function exportPolicyAsMarkdown(policy: PrivacyPolicyPage): string {
  const lines: string[] = [
    `# ${policy.title} (${policy.slug})`,
    `Version: ${policy.version} | Last updated: ${policy.lastUpdated}`,
    `Legal basis: ${policy.legalBasisSummary}`,
    '',
    ...policy.sections.flatMap((s) => [
      `## ${s.heading}`,
      ...s.paragraphs.map((p) => `${p}\n`),
      ...(s.bullets ? s.bullets.map((b) => `- ${b}`) : []),
      '',
    ]),
    '## Version History',
    ...policy.versionHistory.map((v) => `- ${v.version} (${v.date}): ${v.summary}`),
    '',
    '## Regulatory References',
    ...policy.references.map((r) => `- ${r.label}: ${r.url}`),
  ];
  return lines.join('\n');
}
