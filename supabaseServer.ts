import type express from "express";

export type SupabaseUserRole =
  | "patient"
  | "chw"
  | "doctor"
  | "pharmacist"
  | "lab"
  | "government"
  | "researcher"
  | "admin";

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  serviceRoleKey: string | null;
}

export interface SupabaseProfile {
  id: string;
  email: string;
  full_name: string;
  role: SupabaseUserRole;
  country_code: string;
  country_name: string;
  health_facility: string | null;
  specialty: string | null;
  national_health_id_or_license: string | null;
  avatar_url: string | null;
  bio: string | null;
  email_verified: boolean;
  mfa_enabled: boolean;
  settings: Record<string, unknown>;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuthenticatedSupabaseRequest extends express.Request {
  supabaseToken?: string;
  supabaseUserId?: string;
  supabaseEmail?: string;
  supabaseProfile?: SupabaseProfile;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value.trim());
}

export function getSupabaseConfig(): SupabaseConfig | null {
  const rawUrl = (process.env.SUPABASE_URL || "").trim();
  const anonKey = (process.env.SUPABASE_ANON_KEY || "").trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim() || null;

  if (!rawUrl || !anonKey) return null;

  try {
    const parsed = new URL(rawUrl);
    const isDev = process.env.NODE_ENV !== "production";
    if (parsed.protocol !== "https:" && !(isDev && parsed.protocol === "http:")) {
      return null;
    }
    const hostname = parsed.hostname.toLowerCase();
    // Block cloud metadata / link-local hosts
    if (hostname === "169.254.169.254" || hostname === "metadata.google.internal") {
      return null;
    }
    return {
      url: `${parsed.origin}${parsed.pathname.replace(/\/+$/, "")}`,
      anonKey,
      serviceRoleKey,
    };
  } catch {
    return null;
  }
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

export function isSupabaseAdminConfigured(): boolean {
  const cfg = getSupabaseConfig();
  return Boolean(cfg && cfg.serviceRoleKey);
}

export function extractBearerToken(req: express.Request): string | null {
  const header = req.headers.authorization;
  if (typeof header !== "string") return null;
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match && match[1] ? match[1].trim() : null;
}

async function supabaseFetch(
  baseUrl: string,
  endpointPath: string,
  headers: Record<string, string>,
  init: RequestInit = {}
): Promise<Response> {
  const merged = new Headers(init.headers);
  for (const [key, val] of Object.entries(headers)) {
    merged.set(key, val);
  }
  if (init.body && !merged.has("Content-Type")) {
    merged.set("Content-Type", "application/json");
  }
  return fetch(`${baseUrl}${endpointPath}`, {
    ...init,
    headers: merged,
    signal: AbortSignal.timeout(15_000),
  });
}

export function supabaseAuthRequest(
  config: SupabaseConfig,
  endpointPath: string,
  init: RequestInit = {},
  accessToken?: string
): Promise<Response> {
  const headers: Record<string, string> = {
    apikey: config.anonKey,
    Accept: "application/json",
  };
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  return supabaseFetch(config.url, `/auth/v1${endpointPath}`, headers, init);
}

// Runs PostgREST queries under the caller's verified JWT so PostgreSQL RLS is enforced.
export function supabaseUserRest(
  config: SupabaseConfig,
  endpointPath: string,
  accessToken: string,
  init: RequestInit = {}
): Promise<Response> {
  return supabaseFetch(
    config.url,
    `/rest/v1${endpointPath}`,
    {
      apikey: config.anonKey,
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/json",
    },
    init
  );
}

// Runs server-authoritative PostgREST queries via service_role (never exposed to browser).
export function supabaseAdminRest(
  config: SupabaseConfig,
  endpointPath: string,
  init: RequestInit = {}
): Promise<Response> {
  if (!config.serviceRoleKey) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured on the server.");
  }
  return supabaseFetch(
    config.url,
    `/rest/v1${endpointPath}`,
    {
      apikey: config.serviceRoleKey,
      Authorization: `Bearer ${config.serviceRoleKey}`,
      Accept: "application/json",
    },
    init
  );
}

export async function fetchUserProfile(
  config: SupabaseConfig,
  accessToken: string,
  userId: string
): Promise<SupabaseProfile | null> {
  if (!isValidUuid(userId)) return null;
  const query = `/profiles?id=eq.${encodeURIComponent(userId)}&select=*&limit=1`;
  const res = await supabaseUserRest(config, query, accessToken);
  if (!res.ok) return null;
  const rows = (await res.json().catch(() => [])) as SupabaseProfile[];
  return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
}

export function requireSupabaseConfigured(
  _req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  if (!getSupabaseConfig()) {
    return res.status(503).json({
      ok: false,
      mode: "preview",
      error: "Supabase is not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY in server secrets.",
    });
  }
  next();
}

export async function requireSupabaseAuth(
  req: AuthenticatedSupabaseRequest,
  res: express.Response,
  next: express.NextFunction
) {
  const config = getSupabaseConfig();
  if (!config) {
    return res.status(503).json({
      ok: false,
      mode: "preview",
      error: "Supabase is not configured on this server.",
    });
  }

  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ ok: false, error: "Authentication required." });
  }

  try {
    const authRes = await supabaseAuthRequest(config, "/user", { method: "GET" }, token);
    if (!authRes.ok) {
      return res.status(401).json({ ok: false, error: "Invalid or expired session token." });
    }
    const authUser = (await authRes.json()) as { id?: string; email?: string };
    if (!authUser?.id || !isValidUuid(authUser.id)) {
      return res.status(401).json({ ok: false, error: "Invalid user identity." });
    }

    const profile = await fetchUserProfile(config, token, authUser.id);
    if (!profile || !profile.is_active) {
      return res.status(403).json({ ok: false, error: "Account profile is inactive or missing." });
    }

    req.supabaseToken = token;
    req.supabaseUserId = authUser.id;
    req.supabaseEmail = authUser.email || profile.email;
    req.supabaseProfile = profile;
    next();
  } catch {
    return res.status(502).json({ ok: false, error: "Unable to verify session with authentication service." });
  }
}

export function requireSupabaseRole(...allowedRoles: SupabaseUserRole[]) {
  return (
    req: AuthenticatedSupabaseRequest,
    res: express.Response,
    next: express.NextFunction
  ) => {
    const role = req.supabaseProfile?.role;
    if (!role || !allowedRoles.includes(role)) {
      return res.status(403).json({
        ok: false,
        error: "You do not have permission to perform this action.",
      });
    }
    next();
  };
}
