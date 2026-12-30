import type { AfricanLanguage, UserRole } from '../types';
import type { UserAccount } from '../data/userProfileStore';

export interface SupabaseBackendProfile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  country_code: string;
  country_name: string;
  health_facility: string | null;
  specialty?: string | null;
  national_health_id_or_license: string | null;
  avatar_url: string | null;
  bio: string | null;
  email_verified: boolean;
  settings?: Record<string, unknown>;
  last_login_at?: string | null;
  created_at: string;
}

export interface SupabaseHealthStatus {
  supabaseConfigured: boolean;
  supabaseAdminConfigured: boolean;
}

// Keep verified JWT tokens strictly in JS memory (never written to localStorage/sessionStorage).
let memoryAccessToken: string | null = null;
let memoryRefreshToken: string | null = null;
let cachedSupabaseStatus: SupabaseHealthStatus | null = null;

export function getSupabaseAccessToken(): string | null {
  return memoryAccessToken;
}

export function clearSupabaseSession(): void {
  memoryAccessToken = null;
  memoryRefreshToken = null;
}

function setSupabaseSession(accessToken: string | null, refreshToken: string | null): void {
  memoryAccessToken = accessToken;
  memoryRefreshToken = refreshToken;
}

function authHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...extra,
  };
  if (memoryAccessToken) {
    headers.Authorization = `Bearer ${memoryAccessToken}`;
  }
  return headers;
}

export function mapSupabaseProfileToUserAccount(profile: SupabaseBackendProfile): UserAccount {
  const settings = (profile.settings || {}) as Record<string, unknown>;
  const defaultLanguage = (settings.defaultLanguage as AfricanLanguage) || 'en';
  return {
    id: profile.id,
    email: profile.email,
    fullName: profile.full_name,
    role: profile.role,
    countryCode: profile.country_code,
    countryName: profile.country_name,
    healthFacility: profile.health_facility || `${profile.country_name} Health Facility`,
    nationalHealthIdOrLicense: profile.national_health_id_or_license || '',
    avatarUrl: profile.avatar_url || undefined,
    bio: profile.bio || undefined,
    joinedDate: profile.created_at.split('T')[0],
    emailVerified: Boolean(profile.email_verified),
    lastLoginAt: profile.last_login_at || undefined,
    settings: {
      offlineFirstMode: settings.offlineFirstMode !== false,
      lowBandwidthOptimization: Boolean(settings.lowBandwidthOptimization),
      biometricGateRequired: Boolean(settings.biometricGateRequired),
      soundAlertsEnabled: settings.soundAlertsEnabled !== false,
      highContrastMode: Boolean(settings.highContrastMode),
      autoSyncWhenOnline: settings.autoSyncWhenOnline !== false,
      telemedicinePushNotifications: settings.telemedicinePushNotifications !== false,
      defaultLanguage,
    },
    gamification: {
      level: 1,
      levelTitle: 'Clinical Member',
      currentXp: 0,
      nextLevelXp: 500,
      dailyStreak: 0,
      screeningsCompleted: 0,
      triageReviewsCount: 0,
      syncsPushed: 0,
      badges: [],
    },
    savedPatientIds: [],
    pinnedDiseaseAlerts: [],
    createdNotes: [],
  };
}

export async function checkSupabaseBackendStatus(forceRefresh = false): Promise<SupabaseHealthStatus> {
  if (cachedSupabaseStatus && !forceRefresh) return cachedSupabaseStatus;
  try {
    const res = await fetch('/api/health', { method: 'GET' });
    if (!res.ok) throw new Error('Health check failed');
    const data = (await res.json()) as {
      integrations?: { supabaseConfigured?: boolean; supabaseAdminConfigured?: boolean };
    };
    cachedSupabaseStatus = {
      supabaseConfigured: Boolean(data.integrations?.supabaseConfigured),
      supabaseAdminConfigured: Boolean(data.integrations?.supabaseAdminConfigured),
    };
    return cachedSupabaseStatus;
  } catch {
    cachedSupabaseStatus = { supabaseConfigured: false, supabaseAdminConfigured: false };
    return cachedSupabaseStatus;
  }
}

export async function supabaseSignUp(details: {
  fullName: string;
  email: string;
  password: string;
  requestedRole: UserRole;
  countryCode: string;
  countryName: string;
  healthFacility?: string;
  licenseOrId?: string;
}): Promise<{
  ok: boolean;
  requiresEmailVerification?: boolean;
  user?: UserAccount;
  error?: string;
}> {
  const res = await fetch('/api/supabase/auth/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(details),
  });
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    requiresEmailVerification?: boolean;
    session?: { accessToken: string; refreshToken: string | null } | null;
    profile?: SupabaseBackendProfile | null;
    error?: string;
  };
  if (!res.ok || !data.ok) {
    return { ok: false, error: data.error || 'Registration failed.' };
  }
  if (data.session?.accessToken) {
    setSupabaseSession(data.session.accessToken, data.session.refreshToken);
  }
  return {
    ok: true,
    requiresEmailVerification: Boolean(data.requiresEmailVerification),
    user: data.profile ? mapSupabaseProfileToUserAccount(data.profile) : undefined,
  };
}

export async function supabaseSignIn(
  email: string,
  password: string
): Promise<{ ok: boolean; user?: UserAccount; error?: string }> {
  const res = await fetch('/api/supabase/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    session?: { accessToken: string; refreshToken: string | null };
    profile?: SupabaseBackendProfile;
    error?: string;
  };
  if (!res.ok || !data.ok || !data.session?.accessToken || !data.profile) {
    return { ok: false, error: data.error || 'Invalid email or password.' };
  }
  setSupabaseSession(data.session.accessToken, data.session.refreshToken);
  return { ok: true, user: mapSupabaseProfileToUserAccount(data.profile) };
}

export async function supabaseSignOut(): Promise<void> {
  if (memoryAccessToken) {
    try {
      await fetch('/api/supabase/auth/logout', {
        method: 'POST',
        headers: authHeaders(),
      });
    } catch {
      // Clear local memory session regardless
    }
  }
  clearSupabaseSession();
}

export async function supabaseRequestPasswordReset(
  email: string
): Promise<{ ok: boolean; message?: string; error?: string }> {
  const res = await fetch('/api/supabase/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    message?: string;
    error?: string;
  };
  return { ok: Boolean(res.ok && data.ok), message: data.message, error: data.error };
}

export async function supabaseUpdateProfile(
  updates: Partial<{
    full_name: string;
    country_code: string;
    country_name: string;
    health_facility: string;
    specialty: string;
    bio: string;
    avatar_url: string;
    settings: Record<string, unknown>;
  }>
): Promise<{ ok: boolean; user?: UserAccount; error?: string }> {
  if (!memoryAccessToken) return { ok: false, error: 'Not signed in with Supabase.' };
  const res = await fetch('/api/supabase/profile', {
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify(updates),
  });
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    profile?: SupabaseBackendProfile;
    error?: string;
  };
  if (!res.ok || !data.ok || !data.profile) {
    return { ok: false, error: data.error || 'Failed to update profile.' };
  }
  return { ok: true, user: mapSupabaseProfileToUserAccount(data.profile) };
}

export async function supabaseSaveConsent(
  category: string,
  granted: boolean,
  authorizationMethod: string = 'explicit_checkbox',
  policyVersion = '1.0'
): Promise<boolean> {
  if (!memoryAccessToken) return false;
  try {
    const res = await fetch(`/api/supabase/consents/${encodeURIComponent(category)}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify({ granted, authorizationMethod, policyVersion }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function supabaseSubmitDsr(input: {
  requestType: string;
  subject: string;
  details: string;
}): Promise<boolean> {
  if (!memoryAccessToken) return false;
  try {
    const res = await fetch('/api/supabase/dsr', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(input),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function supabaseAddAuthorizedProvider(input: {
  providerName: string;
  scopeSummary: string;
  facilityName?: string;
  roleLabel?: string;
}): Promise<boolean> {
  if (!memoryAccessToken) return false;
  try {
    const res = await fetch('/api/supabase/providers', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(input),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function supabaseReportIncident(input: {
  title: string;
  description?: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  dataCategories?: string[];
}): Promise<boolean> {
  if (!memoryAccessToken) return false;
  try {
    const res = await fetch('/api/supabase/incidents', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(input),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function supabaseRecordPolicyAck(
  policySlug: string,
  policyVersion = '1.0'
): Promise<boolean> {
  if (!memoryAccessToken) return false;
  try {
    const res = await fetch('/api/supabase/policy-ack', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ policySlug, policyVersion }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function supabaseListRoleRequests() {
  if (!memoryAccessToken) return [];
  const res = await fetch('/api/supabase/role-requests', { headers: authHeaders() });
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; requests?: unknown[] };
  return data.ok && Array.isArray(data.requests) ? data.requests : [];
}

export async function supabaseDecideRoleRequest(
  requestId: string,
  decision: 'approved' | 'rejected',
  reviewNotes = ''
): Promise<boolean> {
  if (!memoryAccessToken) return false;
  const res = await fetch(`/api/supabase/admin/role-requests/${encodeURIComponent(requestId)}/decision`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ decision, reviewNotes }),
  });
  return res.ok;
}

export async function supabaseFetchAuditLogs() {
  if (!memoryAccessToken) return [];
  const res = await fetch('/api/supabase/audit-logs', { headers: authHeaders() });
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; logs?: unknown[] };
  return data.ok && Array.isArray(data.logs) ? data.logs : [];
}
