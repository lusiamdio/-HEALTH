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

export const INITIAL_USER_ACCOUNTS: UserAccount[] = [];

// Helper functions for LocalStorage Persistence (no seeded demo accounts)
export function loadAllUserAccounts(): UserAccount[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_USERS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((u: unknown): u is UserAccount => {
        if (!u || typeof u !== 'object') return false;
        const role = (u as { role?: string }).role;
        return role !== 'radiologist' && role !== 'ngo';
      })
      .map((u: UserAccount) => {
        const password = u.password
          ? u.password.startsWith(HASH_PREFIX)
            ? u.password
            : createHashedPassword(u.password, u.email)
          : undefined;
        return { ...u, emailVerified: u.emailVerified ?? false, password };
      });
  } catch {
    return [];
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
  if (typeof window === 'undefined') return '';
  try {
    const savedId = localStorage.getItem(STORAGE_KEY_CURRENT_USER);
    if (savedId) return savedId;
    return '';
  } catch {
    return '';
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
