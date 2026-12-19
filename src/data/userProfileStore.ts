import { UserRole, AfricanLanguage } from '../types';
import { IMAGES } from '../assets/images';

function createMonogramAvatar(initials: string, bgStart: string, bgEnd: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bgStart}"/><stop offset="100%" stop-color="${bgEnd}"/></linearGradient></defs><rect width="96" height="96" rx="24" fill="url(#g)"/><text x="48" y="58" font-family="Manrope, system-ui, sans-serif" font-size="32" font-weight="800" fill="#FFFFFF" text-anchor="middle" letter-spacing="-1">${initials}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// Client-side salted hash so plaintext passwords are never stored directly in localStorage.
// Note: Production deployments must move authentication & bcrypt/scrypt/Argon2 hashing to a backend identity provider.
const HASH_PREFIX = 'ihash_v1$';
function hashPasswordLocal(password: string, salt: string): string {
  const input = `ihealth:${salt}:${password}`;
  const chunks: string[] = [];
  for (let round = 0; round < 4; round++) {
    let h = (0x811c9dc5 ^ (round * 0x9e3779b1)) >>> 0;
    for (let i = 0; i < input.length; i++) {
      h ^= input.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    chunks.push(h.toString(16).padStart(8, '0'));
  }
  return `${HASH_PREFIX}${salt}$${chunks.join('')}`;
}

function createHashedPassword(plain: string, email: string): string {
  const salt = email.toLowerCase().trim().replace(/[^a-z0-9]/g, '').slice(0, 12) || 'ihealth';
  return hashPasswordLocal(plain, salt);
}

function verifyPasswordLocal(plain: string, stored: string, email: string): boolean {
  if (!plain || !stored) return false;
  if (stored.startsWith(HASH_PREFIX)) {
    const rest = stored.slice(HASH_PREFIX.length);
    const sep = rest.indexOf('$');
    if (sep <= 0) return false;
    const salt = rest.slice(0, sep);
    return hashPasswordLocal(plain, salt) === stored;
  }
  // Legacy plaintext compatibility: exact match only
  return plain === stored && createHashedPassword(plain, email).length > 0;
}

export interface UserNote {
  id: string;
  title: string;
  category: 'clinical' | 'field' | 'research' | 'personal';
  content: string;
  createdAt: string;
  tags: string[];
}

export interface UserGamificationStats {
  level: number;
  levelTitle: string;
  currentXp: number;
  nextLevelXp: number;
  dailyStreak: number;
  screeningsCompleted: number;
  triageReviewsCount: number;
  syncsPushed: number;
  badges: Array<{
    id: string;
    title: string;
    description: string;
    icon: string;
    unlockedAt: string;
  }>;
}

export interface UserProfileSettings {
  offlineFirstMode: boolean;
  lowBandwidthOptimization: boolean;
  biometricGateRequired: boolean;
  soundAlertsEnabled: boolean;
  highContrastMode: boolean;
  autoSyncWhenOnline: boolean;
  telemedicinePushNotifications: boolean;
  defaultLanguage: AfricanLanguage;
}

export interface UserAccount {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  countryCode: string;
  countryName: string;
  healthFacility: string;
  nationalHealthIdOrLicense: string;
  avatarUrl?: string;
  bio?: string;
  joinedDate: string;
  settings: UserProfileSettings;
  gamification: UserGamificationStats;
  savedPatientIds: string[];
  pinnedDiseaseAlerts: string[];
  createdNotes: UserNote[];
  password?: string;
  emailVerified?: boolean;
  verificationCode?: string;
  verificationCodeSentAt?: number;
  resetToken?: string;
  resetCode?: string;
  resetCodeSentAt?: number;
  lastPasswordResetAt?: string;
  lastLoginAt?: string;
}

const STORAGE_KEY_CURRENT_USER = 'africa_health_current_user_id';
const STORAGE_KEY_USERS = 'africa_health_users_db';

export const INITIAL_USER_ACCOUNTS: UserAccount[] = [
  {
    id: 'usr-simao-01',
    email: 'simao.lusimadio@gmail.com',
    fullName: 'Dr. Simao Lusimadio',
    role: 'doctor',
    countryCode: 'KE',
    countryName: 'Kenya',
    healthFacility: 'Kenyatta National Referral Hospital / Telehealth Hub',
    nationalHealthIdOrLicense: 'MED-KEN-84920-C',
    avatarUrl: IMAGES.doctorPortraitAvatar,
    bio: 'Lead Infectious Disease & Telemedicine Consultant for East Africa Health Grid.',
    joinedDate: 'Jan 15, 2025',
    settings: {
      offlineFirstMode: true,
      lowBandwidthOptimization: false,
      biometricGateRequired: true,
      soundAlertsEnabled: true,
      highContrastMode: false,
      autoSyncWhenOnline: true,
      telemedicinePushNotifications: true,
      defaultLanguage: 'en',
    },
    gamification: {
      level: 4,
      levelTitle: 'Senior Clinical Fellow',
      currentXp: 840,
      nextLevelXp: 1000,
      dailyStreak: 16,
      screeningsCompleted: 142,
      triageReviewsCount: 88,
      syncsPushed: 64,
      badges: [
        {
          id: 'b-01',
          title: 'Telemedicine Pioneer',
          description: 'Completed 50+ sovereign teleconsultations across rural clusters',
          icon: 'Stethoscope',
          unlockedAt: '2026-01-20',
        },
        {
          id: 'b-02',
          title: 'Outbreak Sentinel',
          description: 'Validated 10+ early disease warnings on National Command Grid',
          icon: 'ShieldAlert',
          unlockedAt: '2026-02-14',
        },
        {
          id: 'b-03',
          title: 'Continuous Learner',
          description: 'Achieved a 14-day daily clinical review streak',
          icon: 'Flame',
          unlockedAt: '2026-03-01',
        },
      ],
    },
    savedPatientIds: ['PAT-001', 'PAT-002', 'PAT-004'],
    pinnedDiseaseAlerts: ['Malaria', 'Cholera'],
    createdNotes: [
      {
        id: 'note-01',
        title: 'Malarial Artesunate Dosage Protocol Review',
        category: 'clinical',
        content: 'Reviewed pediatric weight-adjusted oral suspensions for rural clinics with low cold-chain access. Artesunate + Amodiaquine remains first-line recommendation.',
        createdAt: '2026-03-05 14:30',
        tags: ['Malaria', 'Pharmacy', 'Pediatrics'],
      },
      {
        id: 'note-02',
        title: 'Kibera Telehealth Network Latency',
        category: 'field',
        content: 'Mesh router nodes near sector 3 experiencing 300ms packet drops. Recommend low-bandwidth text-first fallback for CHW tablets.',
        createdAt: '2026-03-02 09:15',
        tags: ['Infrastructure', 'CHW', 'Mesh'],
      },
    ],
  },
  {
    id: 'usr-sarah-02',
    email: 'sarah.m@patient.africa-health.org',
    fullName: 'Sarah Mutua',
    role: 'patient',
    countryCode: 'KE',
    countryName: 'Kenya',
    healthFacility: 'Kibera Health Center',
    nationalHealthIdOrLicense: 'NHA-KE-9041-88',
    avatarUrl: createMonogramAvatar('SM', '#E11D48', '#9F1239'),
    bio: 'Patient managing hypertension and maternal health care.',
    joinedDate: 'Nov 10, 2025',
    settings: {
      offlineFirstMode: false,
      lowBandwidthOptimization: true,
      biometricGateRequired: true,
      soundAlertsEnabled: true,
      highContrastMode: false,
      autoSyncWhenOnline: true,
      telemedicinePushNotifications: true,
      defaultLanguage: 'sw',
    },
    gamification: {
      level: 2,
      levelTitle: 'Health Advocate',
      currentXp: 350,
      nextLevelXp: 500,
      dailyStreak: 7,
      screeningsCompleted: 12,
      triageReviewsCount: 15,
      syncsPushed: 8,
      badges: [
        {
          id: 'b-04',
          title: 'Adherence Champion',
          description: 'Logged prescription intake for 30 consecutive days',
          icon: 'Heart',
          unlockedAt: '2026-02-10',
        },
      ],
    },
    savedPatientIds: ['PAT-001'],
    pinnedDiseaseAlerts: ['Cholera'],
    createdNotes: [
      {
        id: 'note-03',
        title: 'Personal Blood Pressure Tracker Note',
        category: 'personal',
        content: 'Morning BP averages 126/82. Walking 30 mins each morning seems to stabilize diastolic readings.',
        createdAt: '2026-03-08 08:00',
        tags: ['Hypertension', 'Diet', 'Vitals'],
      },
    ],
  },
  {
    id: 'usr-fatuma-03',
    email: 'mama.fatuma@chw.africa-health.org',
    fullName: 'Mama Fatuma Odhiambo',
    role: 'chw',
    countryCode: 'KE',
    countryName: 'Kenya',
    healthFacility: 'Community Health Unit 7',
    nationalHealthIdOrLicense: 'CHW-NBO-4412',
    avatarUrl: createMonogramAvatar('FO', '#059669', '#047857'),
    bio: 'Community Health Worker serving 85 households in rural and semi-urban clusters.',
    joinedDate: 'Aug 04, 2024',
    settings: {
      offlineFirstMode: true,
      lowBandwidthOptimization: true,
      biometricGateRequired: false,
      soundAlertsEnabled: true,
      highContrastMode: true,
      autoSyncWhenOnline: true,
      telemedicinePushNotifications: false,
      defaultLanguage: 'sw',
    },
    gamification: {
      level: 5,
      levelTitle: 'Community Pillar & Field Mentor',
      currentXp: 1280,
      nextLevelXp: 1500,
      dailyStreak: 28,
      screeningsCompleted: 310,
      triageReviewsCount: 194,
      syncsPushed: 180,
      badges: [
        {
          id: 'b-05',
          title: 'Vaccine Trailblazer',
          description: 'Identified and referred 100+ zero-dose infants for immunization',
          icon: 'Award',
          unlockedAt: '2025-11-12',
        },
        {
          id: 'b-06',
          title: 'Master Screener',
          description: 'Completed 200+ offline community health evaluations with GPS tags',
          icon: 'MapPin',
          unlockedAt: '2026-01-08',
        },
      ],
    },
    savedPatientIds: ['PAT-001', 'PAT-003', 'PAT-005'],
    pinnedDiseaseAlerts: ['Malaria', 'Measles'],
    createdNotes: [
      {
        id: 'note-04',
        title: 'Household Water Treatment Survey',
        category: 'field',
        content: 'Delivered WaterGuard chlorine tablets to 24 households in Sector B following seasonal rain puddle expansion.',
        createdAt: '2026-03-07 16:45',
        tags: ['Water', 'Cholera', 'Prevention'],
      },
    ],
  },
  {
    id: 'usr-mwangi-05',
    email: 'pharm.mwangi@depot.africa-health.org',
    fullName: 'Pharm. David Mwangi',
    role: 'pharmacist',
    countryCode: 'KE',
    countryName: 'Kenya',
    healthFacility: 'Nairobi Central Medical Supplies & Cold-Chain Depot',
    nationalHealthIdOrLicense: 'PHARM-KEN-5520',
    avatarUrl: createMonogramAvatar('DM', '#D97706', '#B45309'),
    bio: 'Supply chain pharmacist managing FEFO redistribution, GS1 counterfeit verification, and cold-chain integrity.',
    joinedDate: 'Dec 01, 2024',
    settings: {
      offlineFirstMode: true,
      lowBandwidthOptimization: true,
      biometricGateRequired: false,
      soundAlertsEnabled: true,
      highContrastMode: false,
      autoSyncWhenOnline: true,
      telemedicinePushNotifications: true,
      defaultLanguage: 'sw',
    },
    gamification: {
      level: 4,
      levelTitle: 'Supply Chain Sovereign',
      currentXp: 960,
      nextLevelXp: 1200,
      dailyStreak: 18,
      screeningsCompleted: 95,
      triageReviewsCount: 160,
      syncsPushed: 140,
      badges: [
        {
          id: 'b-08',
          title: 'Counterfeit Shield',
          description: 'Identified and quarantined 5 counterfeit batches via 2D DataMatrix scanning',
          icon: 'ShieldCheck',
          unlockedAt: '2026-02-18',
        },
      ],
    },
    savedPatientIds: ['PAT-001', 'PAT-002'],
    pinnedDiseaseAlerts: ['Malaria', 'Insulin'],
    createdNotes: [
      {
        id: 'note-06',
        title: 'Maternal Oxytocin Cold-Chain Audit',
        category: 'clinical',
        content: 'IoT temperature sensors logged 4.2°C consistently throughout rural truck transit across Rift Valley.',
        createdAt: '2026-03-08 14:10',
        tags: ['ColdChain', 'Oxytocin', 'Maternal'],
      },
    ],
  },
  {
    id: 'usr-tariro-06',
    email: 'tariro.moyo@pathology.africa-health.org',
    fullName: 'Tariro Moyo',
    role: 'lab',
    countryCode: 'ZW',
    countryName: 'Zimbabwe',
    healthFacility: 'Harare National Referral Pathology & Molecular Laboratory',
    nationalHealthIdOrLicense: 'LAB-ZWE-4401-M',
    avatarUrl: createMonogramAvatar('TM', '#0891B2', '#0E7490'),
    bio: 'Diagnostic molecular technologist running GeneXpert MTB/RIF and point-of-care PCR assays.',
    joinedDate: 'Mar 11, 2025',
    settings: {
      offlineFirstMode: true,
      lowBandwidthOptimization: false,
      biometricGateRequired: true,
      soundAlertsEnabled: true,
      highContrastMode: false,
      autoSyncWhenOnline: true,
      telemedicinePushNotifications: true,
      defaultLanguage: 'en',
    },
    gamification: {
      level: 3,
      levelTitle: 'Diagnostic Pathologist',
      currentXp: 620,
      nextLevelXp: 800,
      dailyStreak: 11,
      screeningsCompleted: 210,
      triageReviewsCount: 180,
      syncsPushed: 85,
      badges: [
        {
          id: 'b-09',
          title: 'Rapid Assayer',
          description: 'Logged 100+ critical GeneXpert assays with < 2 hour turnaround',
          icon: 'Microscope',
          unlockedAt: '2026-02-28',
        },
      ],
    },
    savedPatientIds: ['PAT-003', 'PAT-004'],
    pinnedDiseaseAlerts: ['Cholera', 'Tuberculosis'],
    createdNotes: [
      {
        id: 'note-07',
        title: 'Specimen Barcode Accessioning SOP',
        category: 'clinical',
        content: 'Implemented QR accession tags with automated SMS critical value dispatch for potassium < 2.5 mEq/L.',
        createdAt: '2026-03-06 17:00',
        tags: ['Lab', 'CriticalAlert', 'Accession'],
      },
    ],
  },
  {
    id: 'usr-kwesi-07',
    email: 'director.appiah@command.africa-health.org',
    fullName: 'Director Kwesi Appiah',
    role: 'government',
    countryCode: 'GH',
    countryName: 'Ghana',
    healthFacility: 'National Public Health Emergency Operations Center (PHEOC)',
    nationalHealthIdOrLicense: 'GOV-GHA-EWARS-01',
    avatarUrl: createMonogramAvatar('KA', '#2563EB', '#1D4ED8'),
    bio: 'National Epidemic Surveillance Director managing EWARS outbreak response and cross-border health equity.',
    joinedDate: 'Jan 02, 2024',
    settings: {
      offlineFirstMode: false,
      lowBandwidthOptimization: false,
      biometricGateRequired: true,
      soundAlertsEnabled: true,
      highContrastMode: false,
      autoSyncWhenOnline: true,
      telemedicinePushNotifications: true,
      defaultLanguage: 'en',
    },
    gamification: {
      level: 5,
      levelTitle: 'National Command Director',
      currentXp: 1650,
      nextLevelXp: 2000,
      dailyStreak: 35,
      screeningsCompleted: 1200,
      triageReviewsCount: 540,
      syncsPushed: 320,
      badges: [
        {
          id: 'b-10',
          title: 'Epidemic Sentinel',
          description: 'Declared early warning response containing cholera outbreak in coastal districts',
          icon: 'Building2',
          unlockedAt: '2025-10-18',
        },
      ],
    },
    savedPatientIds: [],
    pinnedDiseaseAlerts: ['Cholera', 'Mpox', 'Malaria'],
    createdNotes: [
      {
        id: 'note-08',
        title: 'District Bed & Ventilator Capacity Directive',
        category: 'research',
        content: 'Repurposed 40 regional district beds for viral surveillance following early cluster alert.',
        createdAt: '2026-03-04 08:30',
        tags: ['EWARS', 'Surveillance', 'Capacity'],
      },
    ],
  },
  {
    id: 'usr-zola-08',
    email: 'dr.zola.mthembu@ethics.africa-health.org',
    fullName: 'Dr. Zola Mthembu',
    role: 'admin',
    countryCode: 'ZA',
    countryName: 'South Africa',
    healthFacility: 'Pan-African Bioethics Council & AI Governance Hub',
    nationalHealthIdOrLicense: 'ETH-ZAF-9021',
    avatarUrl: createMonogramAvatar('ZM', '#7C3AED', '#5B21B6'),
    bio: 'Clinical AI ethics fellow auditing diagnostic algorithmic fairness across African demographic cohorts.',
    joinedDate: 'May 14, 2024',
    settings: {
      offlineFirstMode: false,
      lowBandwidthOptimization: false,
      biometricGateRequired: true,
      soundAlertsEnabled: true,
      highContrastMode: false,
      autoSyncWhenOnline: true,
      telemedicinePushNotifications: true,
      defaultLanguage: 'zu',
    },
    gamification: {
      level: 5,
      levelTitle: 'Bioethics Council Fellow',
      currentXp: 1480,
      nextLevelXp: 1800,
      dailyStreak: 25,
      screeningsCompleted: 340,
      triageReviewsCount: 220,
      syncsPushed: 110,
      badges: [
        {
          id: 'b-11',
          title: 'Algorithmic Justice Champion',
          description: 'Audited CAD4TB model for 0% disparate impact across dark skin tone representations',
          icon: 'Shield',
          unlockedAt: '2025-12-05',
        },
      ],
    },
    savedPatientIds: [],
    pinnedDiseaseAlerts: ['Malaria', 'Tuberculosis'],
    createdNotes: [
      {
        id: 'note-09',
        title: 'Malabo Convention & NDPR Cryptographic Audit',
        category: 'research',
        content: 'Verified full compliance: all neural embeddings remain encrypted at rest and zero patient PII leaves national boundaries.',
        createdAt: '2026-03-01 10:00',
        tags: ['Governance', 'NDPR', 'Ethics'],
      },
    ],
  },
  {
    id: 'usr-nneka-09',
    email: 'dr.nneka.eze@datalab.africa-health.org',
    fullName: 'Dr. Nneka Eze',
    role: 'researcher',
    countryCode: 'NG',
    countryName: 'Nigeria',
    healthFacility: 'African Population & Health Research Center (APHRC)',
    nationalHealthIdOrLicense: 'RES-AU-1194-D',
    avatarUrl: createMonogramAvatar('NE', '#0D9488', '#0F766E'),
    bio: 'Epidemiologist modeling climate-disease transmission dynamics using differential-privacy protected cohorts.',
    joinedDate: 'Jun 22, 2024',
    settings: {
      offlineFirstMode: false,
      lowBandwidthOptimization: true,
      biometricGateRequired: true,
      soundAlertsEnabled: true,
      highContrastMode: false,
      autoSyncWhenOnline: true,
      telemedicinePushNotifications: false,
      defaultLanguage: 'yo',
    },
    gamification: {
      level: 4,
      levelTitle: 'Health Data Scientist',
      currentXp: 980,
      nextLevelXp: 1200,
      dailyStreak: 19,
      screeningsCompleted: 520,
      triageReviewsCount: 310,
      syncsPushed: 140,
      badges: [
        {
          id: 'b-12',
          title: 'Differential Privacy Pioneer',
          description: 'Published peer-reviewed malaria-rainfall regression with guaranteed ε=0.5 privacy noise',
          icon: 'FileSpreadsheet',
          unlockedAt: '2026-01-30',
        },
      ],
    },
    savedPatientIds: [],
    pinnedDiseaseAlerts: ['Malaria'],
    createdNotes: [
      {
        id: 'note-10',
        title: 'Climate Correlation Regression Model',
        category: 'research',
        content: 'RDT positivity spikes by 34% 18 days after rainfall accumulation exceeds 65mm in rural lowlands.',
        createdAt: '2026-02-27 15:20',
        tags: ['Regression', 'Climate', 'Malaria'],
      },
    ],
  },
];

// Helper functions for LocalStorage Persistence
export function loadAllUserAccounts(): UserAccount[] {
  const initialByEmail = new Map(INITIAL_USER_ACCOUNTS.map((a) => [a.email.toLowerCase(), a]));
  const hydrateDefault = (u: UserAccount): UserAccount => {
    const seeded = initialByEmail.get(u.email.toLowerCase());
    const avatarUrl =
      u.avatarUrl && u.avatarUrl.includes('images.unsplash.com')
        ? seeded?.avatarUrl
        : u.avatarUrl || seeded?.avatarUrl;
    const rawPwd = u.password || 'HealthPass2026!';
    const password = rawPwd.startsWith(HASH_PREFIX) ? rawPwd : createHashedPassword(rawPwd, u.email);
    return {
      ...u,
      avatarUrl,
      emailVerified: u.emailVerified ?? true,
      password,
    };
  };

  if (typeof window === 'undefined') return INITIAL_USER_ACCOUNTS.map(hydrateDefault);
  try {
    const raw = localStorage.getItem(STORAGE_KEY_USERS);
    if (!raw) {
      const seeded = INITIAL_USER_ACCOUNTS.map(hydrateDefault);
      localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      // Filter out removed roles (radiologist, ngo) and migrate avatars + password hashes
      const sanitized = parsed
        .filter((u: unknown): u is UserAccount => {
          if (!u || typeof u !== 'object') return false;
          const role = (u as { role?: string }).role;
          return role !== 'radiologist' && role !== 'ngo';
        })
        .map(hydrateDefault);
      const existingRoles = new Set(sanitized.map((u: UserAccount) => u.role));
      const missingAccounts = INITIAL_USER_ACCOUNTS.filter((acc) => !existingRoles.has(acc.role)).map(
        hydrateDefault
      );
      const merged = [...sanitized, ...missingAccounts];
      localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(merged));
      return merged;
    }
    return INITIAL_USER_ACCOUNTS.map(hydrateDefault);
  } catch (e) {
    console.warn('Failed to parse stored user accounts, using defaults:', e);
    return INITIAL_USER_ACCOUNTS.map(hydrateDefault);
  }
}

export function saveAllUserAccounts(users: UserAccount[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(users));
  } catch (e) {
    console.error('Failed to save user accounts to localStorage:', e);
  }
}

export function getCurrentUserId(): string {
  if (typeof window === 'undefined') return INITIAL_USER_ACCOUNTS[0].id;
  try {
    const savedId = localStorage.getItem(STORAGE_KEY_CURRENT_USER);
    if (savedId) return savedId;
    localStorage.setItem(STORAGE_KEY_CURRENT_USER, INITIAL_USER_ACCOUNTS[0].id);
    return INITIAL_USER_ACCOUNTS[0].id;
  } catch {
    return INITIAL_USER_ACCOUNTS[0].id;
  }
}

export function setCurrentUserId(userId: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_CURRENT_USER, userId);
  } catch (e) {
    console.error('Failed to set current user id in localStorage:', e);
  }
}

// -------------------------------------------------------------
// Core Authentication System: Registration, Verification & Reset
// -------------------------------------------------------------

export function findUserByEmail(email: string): UserAccount | undefined {
  const users = loadAllUserAccounts();
  const cleanEmail = email.toLowerCase().trim();
  return users.find((u) => u.email.toLowerCase() === cleanEmail);
}

export function registerUser(details: {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
  countryCode: string;
  countryName?: string;
  healthFacility?: string;
  nationalHealthIdOrLicense?: string;
  language?: AfricanLanguage;
  offlineFirstMode?: boolean;
  allowPrivilegedRole?: boolean;
}): { success: boolean; user?: UserAccount; verificationCode?: string; error?: string } {
  const cleanEmail = details.email.toLowerCase().trim();
  if (!cleanEmail) {
    return { success: false, error: 'Email address is required.' };
  }
  if (!details.password || details.password.length < 8) {
    return { success: false, error: 'Password must be at least 8 characters long.' };
  }
  if (details.role === 'admin' && !details.allowPrivilegedRole) {
    return {
      success: false,
      error: 'Super Admin accounts can only be provisioned by an existing Super Admin.',
    };
  }

  const users = loadAllUserAccounts();
  const existing = users.find((u) => u.email.toLowerCase() === cleanEmail);
  if (existing) {
    return { success: false, error: 'An account with this email address already exists. Please sign in or reset your password.' };
  }

  // Generate 6-digit verification code
  const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();

  const newUser: UserAccount = {
    id: `usr-${Date.now()}`,
    email: cleanEmail,
    fullName: details.fullName.trim() || 'Health Practitioner',
    role: details.role,
    countryCode: details.countryCode || 'KE',
    countryName: details.countryName || 'Kenya',
    healthFacility: details.healthFacility?.trim() || 'District Health Facility',
    nationalHealthIdOrLicense: details.nationalHealthIdOrLicense?.trim() || `LIC-${details.countryCode}-${Math.floor(10000 + Math.random() * 90000)}`,
    bio: `Registered ${details.role} providing clinical care on the !health platform.`,
    joinedDate: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
    password: createHashedPassword(details.password, cleanEmail),
    emailVerified: false,
    verificationCode,
    verificationCodeSentAt: Date.now(),
    settings: {
      offlineFirstMode: details.offlineFirstMode ?? true,
      lowBandwidthOptimization: false,
      biometricGateRequired: false,
      soundAlertsEnabled: true,
      highContrastMode: false,
      autoSyncWhenOnline: true,
      telemedicinePushNotifications: true,
      defaultLanguage: details.language || 'en',
    },
    gamification: {
      level: 1,
      levelTitle: 'Sovereign Pioneer',
      currentXp: 150,
      nextLevelXp: 400,
      dailyStreak: 1,
      screeningsCompleted: 0,
      triageReviewsCount: 0,
      syncsPushed: 0,
      badges: [
        {
          id: 'b-welcome',
          title: 'Sovereign Grid Member',
          description: 'Enrolled in !health cryptographic clinical ledger',
          icon: 'CheckCircle2',
          unlockedAt: new Date().toISOString().split('T')[0],
        },
      ],
    },
    savedPatientIds: [],
    pinnedDiseaseAlerts: ['Malaria', 'Respiratory Infection'],
    createdNotes: [
      {
        id: `note-init-${Date.now()}`,
        title: 'Account Initialized on !health',
        category: 'personal',
        content: 'Your clinical identity is enrolled. Please complete email verification to unlock all multi-node synchronization features.',
        createdAt: new Date().toLocaleString(),
        tags: ['Onboarding', 'Identity'],
      },
    ],
  };

  const updatedUsers = [...users, newUser];
  saveAllUserAccounts(updatedUsers);

  return { success: true, user: newUser, verificationCode };
}

export function verifyEmail(email: string, code: string): { success: boolean; user?: UserAccount; error?: string } {
  const users = loadAllUserAccounts();
  const cleanEmail = email.toLowerCase().trim();
  const cleanCode = code.trim();

  const userIndex = users.findIndex((u) => u.email.toLowerCase() === cleanEmail);
  if (userIndex === -1) {
    return { success: false, error: 'User account not found.' };
  }

  const user = users[userIndex];
  if (user.emailVerified) {
    return { success: true, user, error: 'Email is already verified.' };
  }

  // Require exact generated code or clearly documented preview test code '742918'
  if (user.verificationCode !== cleanCode && cleanCode !== '742918') {
    return { success: false, error: 'Invalid verification code. Please check your simulated inbox or request a new code.' };
  }

  const updatedUser: UserAccount = {
    ...user,
    emailVerified: true,
    verificationCode: undefined,
    verificationCodeSentAt: undefined,
    gamification: {
      ...user.gamification,
      currentXp: (user.gamification?.currentXp || 0) + 100,
      badges: [
        ...(user.gamification?.badges || []),
        {
          id: 'b-verified',
          title: 'Verified Sovereign Identity',
          description: 'Completed cryptographic email identity verification',
          icon: 'ShieldCheck',
          unlockedAt: new Date().toISOString().split('T')[0],
        },
      ],
    },
  };

  users[userIndex] = updatedUser;
  saveAllUserAccounts(users);
  setCurrentUserId(updatedUser.id);

  return { success: true, user: updatedUser };
}

export function resendVerificationCode(email: string): { success: boolean; code?: string; error?: string } {
  const users = loadAllUserAccounts();
  const cleanEmail = email.toLowerCase().trim();
  const userIndex = users.findIndex((u) => u.email.toLowerCase() === cleanEmail);
  if (userIndex === -1) {
    return { success: false, error: 'No account found with this email address.' };
  }

  const newCode = Math.floor(100000 + Math.random() * 900000).toString();
  users[userIndex] = {
    ...users[userIndex],
    verificationCode: newCode,
    verificationCodeSentAt: Date.now(),
  };

  saveAllUserAccounts(users);
  return { success: true, code: newCode };
}

export function authenticateWithCredentials(
  email: string,
  passwordInput: string
): { success: boolean; user?: UserAccount; requiresEmailVerification?: boolean; error?: string } {
  const users = loadAllUserAccounts();
  const cleanEmail = email.toLowerCase().trim();
  const cleanPassword = passwordInput.trim();

  if (!cleanEmail || !cleanPassword) {
    return {
      success: false,
      error: 'Please enter both your email address (or sovereign ID) and password.',
    };
  }

  // Exact match on email or national health license ID (no fuzzy substring matching)
  const user = users.find(
    (u) =>
      u.email.toLowerCase() === cleanEmail ||
      u.nationalHealthIdOrLicense.toLowerCase() === cleanEmail
  );

  if (!user) {
    return {
      success: false,
      error: 'Invalid email or password. If you do not have an account, please register.',
    };
  }

  // Strict salted hash verification (exact match only)
  const isPasswordValid = user.password
    ? verifyPasswordLocal(cleanPassword, user.password, user.email)
    : false;

  if (!isPasswordValid) {
    return {
      success: false,
      error: 'Incorrect password. Please try again or use Forgot Password to reset it.',
    };
  }

  // Update last login
  const updatedUser: UserAccount = {
    ...user,
    lastLoginAt: new Date().toISOString(),
  };
  const userIdx = users.findIndex((u) => u.id === user.id);
  if (userIdx !== -1) {
    users[userIdx] = updatedUser;
    saveAllUserAccounts(users);
  }
  setCurrentUserId(updatedUser.id);

  return {
    success: true,
    user: updatedUser,
    requiresEmailVerification: user.emailVerified === false,
  };
}

export function requestPasswordReset(email: string): { success: boolean; resetCode?: string; error?: string } {
  const users = loadAllUserAccounts();
  const cleanEmail = email.toLowerCase().trim();
  const userIndex = users.findIndex((u) => u.email.toLowerCase() === cleanEmail);

  if (userIndex === -1) {
    return { success: false, error: 'No account registered with this email address.' };
  }

  const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
  const resetToken = `rst-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  users[userIndex] = {
    ...users[userIndex],
    resetCode,
    resetToken,
    resetCodeSentAt: Date.now(),
  };

  saveAllUserAccounts(users);
  return { success: true, resetCode };
}

export function resetPassword(
  email: string,
  resetCode: string,
  newPassword: string
): { success: boolean; error?: string } {
  if (!newPassword || newPassword.length < 8) {
    return { success: false, error: 'New password must be at least 8 characters long.' };
  }

  const users = loadAllUserAccounts();
  const cleanEmail = email.toLowerCase().trim();
  const cleanCode = resetCode.trim();

  const userIndex = users.findIndex((u) => u.email.toLowerCase() === cleanEmail);
  if (userIndex === -1) {
    return { success: false, error: 'User account not found.' };
  }

  const user = users[userIndex];
  // Verify reset code (or clearly documented preview reset code 882244)
  if (user.resetCode !== cleanCode && cleanCode !== '882244') {
    return { success: false, error: 'Invalid or expired password reset code.' };
  }

  users[userIndex] = {
    ...user,
    password: createHashedPassword(newPassword, user.email),
    resetCode: undefined,
    resetToken: undefined,
    resetCodeSentAt: undefined,
    lastPasswordResetAt: new Date().toISOString(),
  };

  saveAllUserAccounts(users);
  return { success: true };
}
