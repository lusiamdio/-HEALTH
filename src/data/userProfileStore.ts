import { UserRole, AfricanLanguage } from '../types';
import { IMAGES } from '../assets/images';

function createMonogramAvatar(initials: string, bgStart: string, bgEnd: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bgStart}"/><stop offset="100%" stop-color="${bgEnd}"/></linearGradient></defs><rect width="96" height="96" rx="24" fill="url(#g)"/><text x="48" y="58" font-family="Manrope, system-ui, sans-serif" font-size="32" font-weight="800" fill="#FFFFFF" text-anchor="middle" letter-spacing="-1">${initials}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// Local client-side authentication has been retired. All identity verification,
// password hashing, email verification, and password resets are enforced exclusively
// by the server-side Supabase authentication backend.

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
        const { password: _removedPassword, verificationCode: _removedVc, resetCode: _removedRc, resetToken: _removedRt, ...safeProfile } = u;
        void _removedPassword;
        void _removedVc;
        void _removedRc;
        void _removedRt;
        return { ...safeProfile, emailVerified: safeProfile.emailVerified ?? false };
      });
  } catch {
    return [];
  }
}

export function saveAllUserAccounts(users: UserAccount[]): void {
  if (typeof window === 'undefined') return;
  try {
    const sanitized = users.map(({ password: _p, verificationCode: _v, resetCode: _r, resetToken: _t, ...rest }) => {
      void _p;
      void _v;
      void _r;
      void _t;
      return rest;
    });
    localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(sanitized));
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

const BACKEND_AUTH_REQUIRED_MSG =
  'Authentication requires the live backend identity service. Local offline registration and bypass codes are disabled.';

export function registerUser(_details: {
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
  return { success: false, error: BACKEND_AUTH_REQUIRED_MSG };
}

export function verifyEmail(
  _email: string,
  _code: string
): { success: boolean; user?: UserAccount; error?: string } {
  return { success: false, error: BACKEND_AUTH_REQUIRED_MSG };
}

export function resendVerificationCode(
  _email: string
): { success: boolean; code?: string; error?: string } {
  return { success: false, error: BACKEND_AUTH_REQUIRED_MSG };
}

export function authenticateWithCredentials(
  _email: string,
  _passwordInput: string
): { success: boolean; user?: UserAccount; requiresEmailVerification?: boolean; error?: string } {
  return { success: false, error: BACKEND_AUTH_REQUIRED_MSG };
}

export function requestPasswordReset(
  _email: string
): { success: boolean; resetCode?: string; error?: string } {
  return { success: false, error: BACKEND_AUTH_REQUIRED_MSG };
}

export function resetPassword(
  _email: string,
  _resetCode: string,
  _newPassword: string
): { success: boolean; error?: string } {
  return { success: false, error: BACKEND_AUTH_REQUIRED_MSG };
}
