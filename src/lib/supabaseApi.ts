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
    credentials: 'include',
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
    setSupabaseSession(data.session.accessToken, null);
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
    credentials: 'include',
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
  setSupabaseSession(data.session.accessToken, null);
  return { ok: true, user: mapSupabaseProfileToUserAccount(data.profile) };
}

export async function supabaseRefreshSession(): Promise<{
  ok: boolean;
  user?: UserAccount;
}> {
  try {
    const res = await fetch('/api/supabase/auth/refresh', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    if (!res.ok) return { ok: false };
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      session?: { accessToken: string };
      profile?: SupabaseBackendProfile | null;
    };
    if (!data.ok || !data.session?.accessToken) return { ok: false };
    setSupabaseSession(data.session.accessToken, null);
    return {
      ok: true,
      user: data.profile ? mapSupabaseProfileToUserAccount(data.profile) : undefined,
    };
  } catch {
    return { ok: false };
  }
}

export async function supabaseExportMyData(): Promise<{
  ok: boolean;
  data?: Record<string, unknown>;
  error?: string;
}> {
  if (!memoryAccessToken) return { ok: false, error: 'Sign in to export your data.' };
  try {
    const res = await fetch('/api/supabase/dsr/export', {
      method: 'GET',
      credentials: 'include',
      headers: authHeaders(),
    });
    if (!res.ok) return { ok: false, error: 'Unable to export data.' };
    const json = (await res.json()) as Record<string, unknown>;
    return { ok: true, data: json };
  } catch {
    return { ok: false, error: 'Network error while exporting data.' };
  }
}

export async function supabaseSignOut(): Promise<void> {
  if (memoryAccessToken) {
    try {
      await fetch('/api/supabase/auth/logout', {
        method: 'POST',
        credentials: 'include',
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

export interface SupabaseConsentRow {
  id: string;
  user_id: string;
  category: string;
  granted: boolean;
  authorization_method: string;
  policy_version: string;
  updated_at: string;
}

export interface SupabaseProviderRow {
  id: string;
  patient_user_id: string;
  provider_name: string;
  facility_name: string;
  role_label: string;
  scope_summary: string;
  access_granted: boolean;
  created_at: string;
}

export interface SupabaseDsrRow {
  id: string;
  reference_number: string;
  requester_id: string;
  request_type: string;
  subject: string;
  details: string;
  status: string;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface SupabaseIncidentRow {
  id: string;
  incident_code: string;
  reported_by: string | null;
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: string;
  affected_records_estimate: number | null;
  data_categories: string[];
  containment_notes: string | null;
  regulator_notified_at: string | null;
  created_at: string;
}

export interface SupabaseAuditLogRow {
  seq: number;
  audit_id: string;
  actor_id: string | null;
  actor_role: string | null;
  event_type: string;
  resource_type: string;
  resource_id: string | null;
  details: Record<string, unknown>;
  prev_hash: string;
  integrity_hash: string;
  created_at: string;
}

export interface SupabaseRoleRequestRow {
  id: string;
  user_id: string;
  requested_role: UserRole;
  license_or_id: string | null;
  institution_name: string | null;
  justification: string | null;
  status: 'pending' | 'approved' | 'rejected';
  review_notes: string | null;
  created_at: string;
}

export async function supabaseBootstrapWorkspace(): Promise<{
  ok: boolean;
  data?: Record<string, unknown[]>;
}> {
  if (!memoryAccessToken) return { ok: false };
  try {
    const res = await fetch('/api/supabase/data/bootstrap', { headers: authHeaders() });
    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      data?: Record<string, unknown[]>;
    };
    return { ok: Boolean(res.ok && json.ok), data: json.data };
  } catch {
    return { ok: false };
  }
}

export async function supabaseListConsents(): Promise<SupabaseConsentRow[]> {
  if (!memoryAccessToken) return [];
  const res = await fetch('/api/supabase/consents', { headers: authHeaders() });
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; consents?: SupabaseConsentRow[] };
  return data.ok && Array.isArray(data.consents) ? data.consents : [];
}

export async function supabaseListProviders(): Promise<SupabaseProviderRow[]> {
  if (!memoryAccessToken) return [];
  const res = await fetch('/api/supabase/providers', { headers: authHeaders() });
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; providers?: SupabaseProviderRow[] };
  return data.ok && Array.isArray(data.providers) ? data.providers : [];
}

export async function supabaseRemoveAuthorizedProvider(id: string): Promise<boolean> {
  if (!memoryAccessToken) return false;
  try {
    const res = await fetch(`/api/supabase/providers/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function supabaseListDsr(): Promise<SupabaseDsrRow[]> {
  if (!memoryAccessToken) return [];
  const res = await fetch('/api/supabase/dsr', { headers: authHeaders() });
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; requests?: SupabaseDsrRow[] };
  return data.ok && Array.isArray(data.requests) ? data.requests : [];
}

export async function supabaseUpdateDsr(
  id: string,
  status: string,
  resolutionNotes = ''
): Promise<boolean> {
  if (!memoryAccessToken) return false;
  try {
    const res = await fetch(`/api/supabase/dsr/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ status, resolutionNotes }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function supabaseListIncidents(): Promise<SupabaseIncidentRow[]> {
  if (!memoryAccessToken) return [];
  const res = await fetch('/api/supabase/incidents', { headers: authHeaders() });
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; incidents?: SupabaseIncidentRow[] };
  return data.ok && Array.isArray(data.incidents) ? data.incidents : [];
}

export async function supabaseUpdateIncident(
  id: string,
  status: string,
  containmentNotes?: string
): Promise<boolean> {
  if (!memoryAccessToken) return false;
  try {
    const res = await fetch(`/api/supabase/incidents/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ status, containmentNotes }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function supabaseListGovernanceRows<T = Record<string, unknown>>(
  table: string
): Promise<T[]> {
  if (!memoryAccessToken) return [];
  const res = await fetch(`/api/supabase/governance/${encodeURIComponent(table)}`, {
    headers: authHeaders(),
  });
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; rows?: T[] };
  return data.ok && Array.isArray(data.rows) ? data.rows : [];
}

export async function supabaseCreateGovernanceRow<T = Record<string, unknown>>(
  table: string,
  payload: Record<string, unknown>
): Promise<T | null> {
  if (!memoryAccessToken) return null;
  const res = await fetch(`/api/supabase/governance/${encodeURIComponent(table)}`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; row?: T };
  return res.ok && data.ok && data.row ? data.row : null;
}

export async function supabaseUpdateGovernanceRow(
  table: string,
  id: string,
  payload: Record<string, unknown>
): Promise<boolean> {
  if (!memoryAccessToken) return false;
  const res = await fetch(
    `/api/supabase/governance/${encodeURIComponent(table)}/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify(payload),
    }
  );
  return res.ok;
}

export async function supabaseDeleteGovernanceRow(
  table: string,
  id: string
): Promise<boolean> {
  if (!memoryAccessToken) return false;
  const res = await fetch(
    `/api/supabase/governance/${encodeURIComponent(table)}/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      headers: authHeaders(),
    }
  );
  return res.ok;
}

export async function supabaseAdminListProfiles(): Promise<UserAccount[]> {
  if (!memoryAccessToken) return [];
  const res = await fetch('/api/supabase/admin/profiles', { headers: authHeaders() });
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    profiles?: SupabaseBackendProfile[];
  };
  if (!data.ok || !Array.isArray(data.profiles)) return [];
  return data.profiles.map(mapSupabaseProfileToUserAccount);
}

export async function supabaseAdminSetUserRole(
  userId: string,
  role: UserRole,
  reason = ''
): Promise<boolean> {
  if (!memoryAccessToken) return false;
  const res = await fetch(
    `/api/supabase/admin/profiles/${encodeURIComponent(userId)}/role`,
    {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ role, reason }),
    }
  );
  return res.ok;
}

export async function supabaseListRecords<T = Record<string, unknown>>(
  resource: string,
  limit = 100
): Promise<T[]> {
  if (!memoryAccessToken) return [];
  const res = await fetch(
    `/api/supabase/records/${encodeURIComponent(resource)}?limit=${encodeURIComponent(String(limit))}`,
    { headers: authHeaders() }
  );
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; rows?: T[] };
  return data.ok && Array.isArray(data.rows) ? data.rows : [];
}

export async function supabaseCreateRecord<T = Record<string, unknown>>(
  resource: string,
  payload: Record<string, unknown>
): Promise<T | null> {
  if (!memoryAccessToken) return null;
  const res = await fetch(`/api/supabase/records/${encodeURIComponent(resource)}`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; row?: T };
  return res.ok && data.ok && data.row ? data.row : null;
}

export async function supabaseUpdateRecord(
  resource: string,
  id: string,
  payload: Record<string, unknown>
): Promise<boolean> {
  if (!memoryAccessToken) return false;
  const res = await fetch(
    `/api/supabase/records/${encodeURIComponent(resource)}/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify(payload),
    }
  );
  return res.ok;
}

export async function supabaseDeleteRecord(
  resource: string,
  id: string
): Promise<boolean> {
  if (!memoryAccessToken) return false;
  const res = await fetch(
    `/api/supabase/records/${encodeURIComponent(resource)}/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      headers: authHeaders(),
    }
  );
  return res.ok;
}

export async function supabaseVerifyDrugBatch(batchNumber: string): Promise<{
  ok: boolean;
  found: boolean;
  batch: Record<string, unknown> | null;
}> {
  if (!memoryAccessToken) return { ok: false, found: false, batch: null };
  try {
    const res = await fetch(
      `/api/supabase/verify-batch/${encodeURIComponent(batchNumber.trim())}`,
      { headers: authHeaders() }
    );
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      found?: boolean;
      batch?: Record<string, unknown> | null;
    };
    return {
      ok: Boolean(res.ok && data.ok),
      found: Boolean(data.found),
      batch: data.batch || null,
    };
  } catch {
    return { ok: false, found: false, batch: null };
  }
}
