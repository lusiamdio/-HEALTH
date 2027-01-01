import express from "express";
import {
  AuthenticatedSupabaseRequest,
  fetchUserProfile,
  getSupabaseConfig,
  isValidUuid,
  requireSupabaseAuth,
  requireSupabaseConfigured,
  requireSupabaseRole,
  supabaseAdminRest,
  supabaseAuthRequest,
  supabaseUserRest,
  SupabaseUserRole,
} from "./supabaseServer";
import { attachClinicalSupabaseRoutes } from "./supabaseClinicalRoutes";

const REFRESH_COOKIE_NAME = "ihealth_rt";
const COMMON_WEAK_PASSWORDS = new Set([
  "password1234",
  "123456789012",
  "qwertyuiop12",
  "letmein12345",
  "welcome12345",
  "healthpass2026!",
  "changeme1234",
  "admin1234567",
  "iloveyou1234",
  "sunshine1234",
  "princess1234",
  "football1234",
]);

interface LockoutEntry {
  failures: number;
  lockedUntil: number;
}
const loginLockouts = new Map<string, LockoutEntry>();
const MAX_LOGIN_FAILURES = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;

function checkPasswordStrength(password: string): string | null {
  if (password.length < 12) {
    return "Password must be at least 12 characters long.";
  }
  if (COMMON_WEAK_PASSWORDS.has(password.toLowerCase())) {
    return "This password is too common. Choose a stronger, unique passphrase.";
  }
  const hasLetter = /[A-Za-z]/.test(password);
  const hasNumberOrSymbol = /[\d\W_]/.test(password);
  if (!hasLetter || !hasNumberOrSymbol) {
    return "Password must combine letters with at least one number or symbol.";
  }
  return null;
}

function getLockoutKey(req: express.Request, email: string): string {
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  return `${email.toLowerCase()}:${ip}`;
}

function isLoginLocked(key: string): number {
  const entry = loginLockouts.get(key);
  if (!entry) return 0;
  const now = Date.now();
  if (entry.lockedUntil > now) {
    return Math.ceil((entry.lockedUntil - now) / 1000);
  }
  if (entry.lockedUntil > 0 && entry.lockedUntil <= now) {
    loginLockouts.delete(key);
  }
  return 0;
}

function recordLoginFailure(key: string): void {
  const entry = loginLockouts.get(key) || { failures: 0, lockedUntil: 0 };
  entry.failures += 1;
  if (entry.failures >= MAX_LOGIN_FAILURES) {
    entry.lockedUntil = Date.now() + LOCKOUT_DURATION_MS;
  }
  loginLockouts.set(key, entry);
  if (loginLockouts.size > 5000) {
    const now = Date.now();
    for (const [k, v] of loginLockouts.entries()) {
      if (v.lockedUntil > 0 && v.lockedUntil <= now) loginLockouts.delete(k);
    }
  }
}

function parseCookieValue(req: express.Request, name: string): string | null {
  const header = req.headers.cookie;
  if (!header) return null;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(eq + 1).trim());
    }
  }
  return null;
}

function setRefreshCookie(res: express.Response, refreshToken: string | null): void {
  if (!refreshToken) return;
  const isProd = process.env.NODE_ENV === "production";
  const attrs = isProd
    ? "HttpOnly; Secure; SameSite=None; Partitioned; Path=/api/supabase/auth; Max-Age=604800"
    : "HttpOnly; SameSite=Lax; Path=/api/supabase/auth; Max-Age=604800";
  res.setHeader("Set-Cookie", `${REFRESH_COOKIE_NAME}=${encodeURIComponent(refreshToken)}; ${attrs}`);
}

function clearRefreshCookie(res: express.Response): void {
  const isProd = process.env.NODE_ENV === "production";
  const attrs = isProd
    ? "HttpOnly; Secure; SameSite=None; Partitioned; Path=/api/supabase/auth; Max-Age=0"
    : "HttpOnly; SameSite=Lax; Path=/api/supabase/auth; Max-Age=0";
  res.setHeader("Set-Cookie", `${REFRESH_COOKIE_NAME}=; ${attrs}`);
}

function isSameOriginRequest(req: express.Request): boolean {
  const origin = req.headers.origin;
  if (!origin || typeof origin !== "string") return true;
  const host = (req.headers["x-forwarded-host"] || req.headers.host || "").toString().split(",")[0].trim();
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

async function logPrivacyEvent(
  actorId: string | null,
  actorRole: string | null,
  eventType: string,
  resourceType: string,
  resourceId: string | null,
  details: Record<string, unknown> = {}
): Promise<void> {
  const cfg = getSupabaseConfig();
  if (!cfg?.serviceRoleKey) return;
  try {
    await supabaseAdminRest(cfg, "/privacy_audit_logs", {
      method: "POST",
      body: JSON.stringify({
        actor_id: actorId,
        actor_role: actorRole,
        event_type: eventType,
        resource_type: resourceType,
        resource_id: resourceId,
        details,
      }),
    });
  } catch {
    // Non-blocking audit logging
  }
}

const VALID_ROLES = new Set<SupabaseUserRole>([
  "patient",
  "chw",
  "doctor",
  "pharmacist",
  "lab",
  "government",
  "researcher",
  "admin",
]);

const VALID_CONSENT_CATEGORIES = new Set([
  "essential_service",
  "clinical_care",
  "provider_data_sharing",
  "biometric_authentication",
  "biometric_payments",
  "ai_assisted_triage",
  "anonymized_research",
  "public_health_surveillance",
  "analytics_cookies",
]);

const VALID_DSR_TYPES = new Set([
  "access",
  "correction",
  "deletion",
  "objection",
  "portability",
  "consent_withdrawal",
  "complaint",
]);

const VALID_DSR_STATUSES = new Set([
  "received",
  "identity_verification",
  "in_review",
  "fulfilled",
  "rejected",
]);

const VALID_INCIDENT_SEVERITIES = new Set(["low", "medium", "high", "critical"]);
const VALID_INCIDENT_STATUSES = new Set([
  "detected",
  "contained",
  "investigating",
  "regulator_notified",
  "resolved",
]);

// Allowlisted governance register tables + permitted writable fields
const GOVERNANCE_TABLE_FIELDS: Record<string, string[]> = {
  data_inventory_ropa: [
    "activity_name",
    "data_categories",
    "purpose",
    "lawful_basis",
    "retention_period",
    "storage_region",
    "cross_border",
    "dpo_owner",
  ],
  operator_register: [
    "vendor_name",
    "service_role",
    "hosting_region",
    "data_processed",
    "dpa_signed",
    "dpa_signed_date",
    "security_certification",
    "next_review_date",
  ],
  retention_schedules: [
    "record_category",
    "retention_period",
    "legal_authority",
    "disposal_method",
    "legal_hold_active",
  ],
  international_transfers: [
    "recipient_country",
    "recipient_entity",
    "data_categories",
    "transfer_mechanism",
    "adequacy_status",
    "review_date",
  ],
  ai_model_inventory: [
    "model_name",
    "version",
    "clinical_purpose",
    "risk_tier",
    "human_oversight_required",
    "bias_audit_date",
    "status",
    "documentation_url",
  ],
  compliance_checklist: [
    "framework",
    "control_code",
    "requirement",
    "status",
    "owner",
    "evidence_note",
    "reviewed_at",
  ],
};

function cleanStr(val: unknown, maxLen = 500): string {
  if (typeof val !== "string") return "";
  return val.trim().slice(0, maxLen);
}

function isEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}

function pickAllowedFields(
  input: Record<string, unknown>,
  allowed: string[]
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(input, key)) {
      const value = input[key];
      if (typeof value === "string") {
        out[key] = value.trim().slice(0, 2000);
      } else if (typeof value === "boolean" || typeof value === "number" || value === null) {
        out[key] = value;
      } else if (Array.isArray(value)) {
        out[key] = value
          .filter((item): item is string => typeof item === "string")
          .slice(0, 50)
          .map((item) => item.trim().slice(0, 120));
      }
    }
  }
  return out;
}

export function createSupabaseRouter(authLimiter: express.RequestHandler): express.Router {
  const router = express.Router();

  // --- AUTH: Sign Up ---
  router.post("/auth/signup", authLimiter, requireSupabaseConfigured, async (req, res) => {
    const config = getSupabaseConfig()!;
    const body = req.body && typeof req.body === "object" ? (req.body as Record<string, unknown>) : {};
    const email = cleanStr(body.email, 254).toLowerCase();
    const password = typeof body.password === "string" ? body.password : "";
    const fullName = cleanStr(body.fullName, 160);
    const countryCode = cleanStr(body.countryCode, 4).toUpperCase() || "ZA";
    const countryName = cleanStr(body.countryName, 80) || "South Africa";
    const requestedRole = cleanStr(body.requestedRole, 32).toLowerCase();
    const healthFacility = cleanStr(body.healthFacility, 160);
    const licenseOrId = cleanStr(body.licenseOrId, 80);

    const pwdError = checkPasswordStrength(password);
    if (!isEmail(email) || fullName.length < 2 || pwdError) {
      return res.status(400).json({
        ok: false,
        error: pwdError || "Valid email and full name are required.",
      });
    }

    try {
      const upstream = await supabaseAuthRequest(config, "/signup", {
        method: "POST",
        body: JSON.stringify({
          email,
          password,
          data: {
            full_name: fullName,
            country_code: countryCode,
            country_name: countryName,
            requested_role:
              requestedRole && VALID_ROLES.has(requestedRole as SupabaseUserRole) && requestedRole !== "admin"
                ? requestedRole
                : "patient",
            health_facility: healthFacility || null,
            license_or_id: licenseOrId || null,
          },
        }),
      });

      const payload = (await upstream.json().catch(() => ({}))) as {
        access_token?: string;
        refresh_token?: string;
        expires_in?: number;
        user?: { id?: string; email?: string; email_confirmed_at?: string | null };
        msg?: string;
        error_description?: string;
      };

      if (!upstream.ok) {
        return res.status(upstream.status >= 400 && upstream.status < 500 ? upstream.status : 502).json({
          ok: false,
          error: payload.error_description || payload.msg || "Unable to complete registration.",
        });
      }

      const accessToken = payload.access_token || null;
      const userId = payload.user?.id || null;
      const profile =
        accessToken && userId ? await fetchUserProfile(config, accessToken, userId) : null;

      if (payload.refresh_token) {
        setRefreshCookie(res, payload.refresh_token);
      }

      return res.status(201).json({
        ok: true,
        requiresEmailVerification: !payload.user?.email_confirmed_at,
        session: accessToken
          ? {
              accessToken,
              refreshToken: null,
              expiresIn: payload.expires_in || 3600,
            }
          : null,
        user: payload.user
          ? { id: payload.user.id, email: payload.user.email }
          : null,
        profile,
      });
    } catch {
      return res.status(502).json({ ok: false, error: "Unable to reach authentication service." });
    }
  });

  // --- AUTH: Sign In ---
  router.post("/auth/login", authLimiter, requireSupabaseConfigured, async (req, res) => {
    const config = getSupabaseConfig()!;
    const body = req.body && typeof req.body === "object" ? (req.body as Record<string, unknown>) : {};
    const email = cleanStr(body.email, 254).toLowerCase();
    const password = typeof body.password === "string" ? body.password : "";

    if (!isEmail(email) || !password) {
      return res.status(400).json({ ok: false, error: "Email and password are required." });
    }

    const lockoutKey = getLockoutKey(req, email);
    const retryAfter = isLoginLocked(lockoutKey);
    if (retryAfter > 0) {
      res.setHeader("Retry-After", String(retryAfter));
      return res.status(429).json({
        ok: false,
        error: `Too many failed sign-in attempts. Please wait ${Math.ceil(retryAfter / 60)} minute(s) and try again.`,
      });
    }

    try {
      const upstream = await supabaseAuthRequest(config, "/token?grant_type=password", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });

      const payload = (await upstream.json().catch(() => ({}))) as {
        access_token?: string;
        refresh_token?: string;
        expires_in?: number;
        user?: { id?: string; email?: string };
        error_description?: string;
        msg?: string;
      };

      if (!upstream.ok || !payload.access_token || !payload.user?.id) {
        recordLoginFailure(lockoutKey);
        return res.status(401).json({
          ok: false,
          error: payload.error_description || payload.msg || "Invalid email or password.",
        });
      }

      loginLockouts.delete(lockoutKey);
      const profile = await fetchUserProfile(config, payload.access_token, payload.user.id);
      if (!profile || !profile.is_active) {
        return res.status(403).json({ ok: false, error: "Account is inactive or profile missing." });
      }

      if (payload.refresh_token) {
        setRefreshCookie(res, payload.refresh_token);
      }

      return res.json({
        ok: true,
        session: {
          accessToken: payload.access_token,
          refreshToken: null,
          expiresIn: payload.expires_in || 3600,
        },
        profile,
      });
    } catch {
      return res.status(502).json({ ok: false, error: "Unable to reach authentication service." });
    }
  });

  // --- AUTH: Refresh Token (reads HttpOnly partitioned cookie with Origin check) ---
  router.post("/auth/refresh", authLimiter, requireSupabaseConfigured, async (req, res) => {
    if (!isSameOriginRequest(req)) {
      return res.status(403).json({ ok: false, error: "Cross-origin session refresh rejected." });
    }
    const config = getSupabaseConfig()!;
    const body = req.body && typeof req.body === "object" ? (req.body as Record<string, unknown>) : {};
    const refreshToken = parseCookieValue(req, REFRESH_COOKIE_NAME) || cleanStr(body.refreshToken, 1024);
    if (!refreshToken) {
      return res.status(401).json({ ok: false, error: "No active session to refresh." });
    }

    try {
      const upstream = await supabaseAuthRequest(config, "/token?grant_type=refresh_token", {
        method: "POST",
        body: JSON.stringify({ refresh_token: refreshToken }),
      });
      const payload = (await upstream.json().catch(() => ({}))) as {
        access_token?: string;
        refresh_token?: string;
        expires_in?: number;
        user?: { id?: string };
      };
      if (!upstream.ok || !payload.access_token) {
        clearRefreshCookie(res);
        return res.status(401).json({ ok: false, error: "Session refresh failed." });
      }
      if (payload.refresh_token) {
        setRefreshCookie(res, payload.refresh_token);
      }
      const profile = payload.user?.id
        ? await fetchUserProfile(config, payload.access_token, payload.user.id)
        : null;
      return res.json({
        ok: true,
        session: {
          accessToken: payload.access_token,
          refreshToken: null,
          expiresIn: payload.expires_in || 3600,
        },
        profile,
      });
    } catch {
      return res.status(502).json({ ok: false, error: "Unable to refresh session." });
    }
  });

  // --- AUTH: Password Reset Request ---
  router.post("/auth/reset-password", authLimiter, requireSupabaseConfigured, async (req, res) => {
    const config = getSupabaseConfig()!;
    const body = req.body && typeof req.body === "object" ? (req.body as Record<string, unknown>) : {};
    const email = cleanStr(body.email, 254).toLowerCase();
    if (!isEmail(email)) {
      return res.status(400).json({ ok: false, error: "Valid email address is required." });
    }

    try {
      await supabaseAuthRequest(config, "/recover", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      // Always return generic success to avoid email enumeration
      return res.json({
        ok: true,
        message: "If an account exists for that email, a password reset link has been sent.",
      });
    } catch {
      return res.status(502).json({ ok: false, error: "Unable to request password reset." });
    }
  });

  // --- AUTH: Current Session & Sign Out ---
  router.get("/auth/me", requireSupabaseAuth, (req: AuthenticatedSupabaseRequest, res) => {
    return res.json({ ok: true, profile: req.supabaseProfile });
  });

  router.post("/auth/logout", requireSupabaseAuth, async (req: AuthenticatedSupabaseRequest, res) => {
    const config = getSupabaseConfig()!;
    try {
      await supabaseAuthRequest(config, "/logout", { method: "POST" }, req.supabaseToken);
    } catch {
      // Ignore upstream logout failure; client discards in-memory token
    }
    clearRefreshCookie(res);
    return res.json({ ok: true });
  });

  // --- PROFILE ---
  router.get("/profile", requireSupabaseAuth, (req: AuthenticatedSupabaseRequest, res) => {
    return res.json({ ok: true, profile: req.supabaseProfile });
  });

  router.patch("/profile", requireSupabaseAuth, async (req: AuthenticatedSupabaseRequest, res) => {
    const config = getSupabaseConfig()!;
    const body = req.body && typeof req.body === "object" ? (req.body as Record<string, unknown>) : {};
    const updates = pickAllowedFields(body, [
      "full_name",
      "country_code",
      "country_name",
      "health_facility",
      "specialty",
      "bio",
      "avatar_url",
    ]);
    if (body.settings && typeof body.settings === "object" && !Array.isArray(body.settings)) {
      updates.settings = body.settings;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ ok: false, error: "No valid profile fields supplied." });
    }

    try {
      const upstream = await supabaseUserRest(
        config,
        `/profiles?id=eq.${encodeURIComponent(req.supabaseUserId!)}`,
        req.supabaseToken!,
        {
          method: "PATCH",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify(updates),
        }
      );
      const data = await upstream.json().catch(() => null);
      if (!upstream.ok) {
        return res.status(400).json({ ok: false, error: "Unable to update profile." });
      }
      return res.json({ ok: true, profile: Array.isArray(data) ? data[0] : data });
    } catch {
      return res.status(502).json({ ok: false, error: "Database error updating profile." });
    }
  });

  // --- ROLE REQUESTS & SUPER ADMIN APPROVAL ---
  router.get("/role-requests", requireSupabaseAuth, async (req: AuthenticatedSupabaseRequest, res) => {
    const config = getSupabaseConfig()!;
    try {
      const upstream = await supabaseUserRest(
        config,
        `/role_assignment_requests?select=*&order=created_at.desc&limit=100`,
        req.supabaseToken!
      );
      const rows = await upstream.json().catch(() => []);
      if (!upstream.ok) {
        return res.status(upstream.status).json({ ok: false, error: "Unable to load role requests." });
      }
      return res.json({ ok: true, requests: rows });
    } catch {
      return res.status(502).json({ ok: false, error: "Database error loading role requests." });
    }
  });

  router.post(
    "/admin/role-requests/:id/decision",
    requireSupabaseAuth,
    requireSupabaseRole("admin"),
    async (req: AuthenticatedSupabaseRequest, res) => {
      const config = getSupabaseConfig()!;
      const requestId = req.params.id;
      if (!isValidUuid(requestId)) {
        return res.status(400).json({ ok: false, error: "Invalid request ID." });
      }

      const body = req.body && typeof req.body === "object" ? (req.body as Record<string, unknown>) : {};
      const decision = cleanStr(body.decision, 16).toLowerCase();
      const reviewNotes = cleanStr(body.reviewNotes, 500);
      if (decision !== "approved" && decision !== "rejected") {
        return res.status(400).json({ ok: false, error: "Decision must be 'approved' or 'rejected'." });
      }

      try {
        const lookup = await supabaseUserRest(
          config,
          `/role_assignment_requests?id=eq.${encodeURIComponent(requestId)}&select=*&limit=1`,
          req.supabaseToken!
        );
        const found = (await lookup.json().catch(() => [])) as Array<{
          id: string;
          user_id: string;
          requested_role: SupabaseUserRole;
        }>;
        if (!lookup.ok || !Array.isArray(found) || found.length === 0) {
          return res.status(404).json({ ok: false, error: "Role request not found." });
        }

        const target = found[0];
        if (decision === "approved") {
          const rpcRes = await supabaseUserRest(config, `/rpc/admin_set_user_role`, req.supabaseToken!, {
            method: "POST",
            body: JSON.stringify({
              target_user_id: target.user_id,
              new_role: target.requested_role,
              reason: reviewNotes || `Approved request ${requestId}`,
            }),
          });
          if (!rpcRes.ok) {
            return res.status(400).json({ ok: false, error: "Failed to promote user role." });
          }
        }

        const updateRes = await supabaseUserRest(
          config,
          `/role_assignment_requests?id=eq.${encodeURIComponent(requestId)}`,
          req.supabaseToken!,
          {
            method: "PATCH",
            headers: { Prefer: "return=representation" },
            body: JSON.stringify({
              status: decision,
              reviewed_by: req.supabaseUserId,
              review_notes: reviewNotes,
              reviewed_at: new Date().toISOString(),
            }),
          }
        );
        const updated = await updateRes.json().catch(() => null);
        return res.json({ ok: true, request: Array.isArray(updated) ? updated[0] : updated });
      } catch {
        return res.status(502).json({ ok: false, error: "Failed to process role decision." });
      }
    }
  );

  // --- CONSENTS ---
  router.get("/consents", requireSupabaseAuth, async (req: AuthenticatedSupabaseRequest, res) => {
    const config = getSupabaseConfig()!;
    try {
      const upstream = await supabaseUserRest(
        config,
        `/consent_records?select=*&order=category.asc`,
        req.supabaseToken!
      );
      const rows = await upstream.json().catch(() => []);
      if (!upstream.ok) {
        return res.status(upstream.status).json({ ok: false, error: "Unable to load consents." });
      }
      return res.json({ ok: true, consents: rows });
    } catch {
      return res.status(502).json({ ok: false, error: "Database error loading consents." });
    }
  });

  router.put("/consents/:category", requireSupabaseAuth, async (req: AuthenticatedSupabaseRequest, res) => {
    const config = getSupabaseConfig()!;
    const category = cleanStr(req.params.category, 64);
    if (!VALID_CONSENT_CATEGORIES.has(category)) {
      return res.status(400).json({ ok: false, error: "Unsupported consent category." });
    }
    const body = req.body && typeof req.body === "object" ? (req.body as Record<string, unknown>) : {};
    const granted = Boolean(body.granted);
    const authorizationMethod = cleanStr(body.authorizationMethod, 32) || "explicit_checkbox";
    const allowedMethods = new Set([
      "explicit_checkbox",
      "biometric",
      "passkey",
      "guardian_signature",
      "system_essential",
    ]);
    if (!allowedMethods.has(authorizationMethod)) {
      return res.status(400).json({ ok: false, error: "Invalid authorization method." });
    }

    try {
      const upstream = await supabaseUserRest(
        config,
        `/consent_records?on_conflict=user_id,category`,
        req.supabaseToken!,
        {
          method: "POST",
          headers: { Prefer: "resolution=merge-duplicates,return=representation" },
          body: JSON.stringify({
            user_id: req.supabaseUserId,
            category,
            granted,
            authorization_method: authorizationMethod,
            policy_version: cleanStr(body.policyVersion, 20) || "1.0",
          }),
        }
      );
      const data = await upstream.json().catch(() => null);
      if (!upstream.ok) {
        return res.status(400).json({ ok: false, error: "Unable to save consent preference." });
      }
      return res.json({ ok: true, consent: Array.isArray(data) ? data[0] : data });
    } catch {
      return res.status(502).json({ ok: false, error: "Database error saving consent." });
    }
  });

  // --- AUTHORIZED PROVIDERS ---
  router.get("/providers", requireSupabaseAuth, async (req: AuthenticatedSupabaseRequest, res) => {
    const config = getSupabaseConfig()!;
    try {
      const upstream = await supabaseUserRest(
        config,
        `/authorized_providers?select=*&order=created_at.desc`,
        req.supabaseToken!
      );
      const rows = await upstream.json().catch(() => []);
      return res.json({ ok: upstream.ok, providers: upstream.ok ? rows : [] });
    } catch {
      return res.status(502).json({ ok: false, error: "Database error loading providers." });
    }
  });

  router.post("/providers", requireSupabaseAuth, async (req: AuthenticatedSupabaseRequest, res) => {
    const config = getSupabaseConfig()!;
    const body = req.body && typeof req.body === "object" ? (req.body as Record<string, unknown>) : {};
    const providerName = cleanStr(body.providerName, 160);
    const scopeSummary = cleanStr(body.scopeSummary, 400);
    if (!providerName || !scopeSummary) {
      return res.status(400).json({ ok: false, error: "Provider name and sharing scope are required." });
    }

    try {
      const upstream = await supabaseUserRest(config, `/authorized_providers`, req.supabaseToken!, {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          patient_user_id: req.supabaseUserId,
          provider_name: providerName,
          facility_name: cleanStr(body.facilityName, 160) || "Authorized Care Facility",
          role_label: cleanStr(body.roleLabel, 80) || "Healthcare Provider",
          scope_summary: scopeSummary,
          access_granted: true,
        }),
      });
      const data = await upstream.json().catch(() => null);
      if (!upstream.ok) {
        return res.status(400).json({ ok: false, error: "Unable to authorize provider." });
      }
      return res.status(201).json({ ok: true, provider: Array.isArray(data) ? data[0] : data });
    } catch {
      return res.status(502).json({ ok: false, error: "Database error saving provider." });
    }
  });

  router.delete("/providers/:id", requireSupabaseAuth, async (req: AuthenticatedSupabaseRequest, res) => {
    const config = getSupabaseConfig()!;
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ ok: false, error: "Invalid provider ID." });
    }
    try {
      const upstream = await supabaseUserRest(
        config,
        `/authorized_providers?id=eq.${encodeURIComponent(req.params.id)}`,
        req.supabaseToken!,
        { method: "DELETE" }
      );
      return res.json({ ok: upstream.ok });
    } catch {
      return res.status(502).json({ ok: false, error: "Database error removing provider." });
    }
  });

  // --- POLICY ACKNOWLEDGEMENTS ---
  router.post("/policy-ack", requireSupabaseAuth, async (req: AuthenticatedSupabaseRequest, res) => {
    const config = getSupabaseConfig()!;
    const body = req.body && typeof req.body === "object" ? (req.body as Record<string, unknown>) : {};
    const policySlug = cleanStr(body.policySlug, 80);
    const policyVersion = cleanStr(body.policyVersion, 24) || "1.0";
    if (!/^[a-z0-9-]+$/.test(policySlug)) {
      return res.status(400).json({ ok: false, error: "Invalid policy slug." });
    }

    try {
      const upstream = await supabaseUserRest(
        config,
        `/policy_acknowledgements?on_conflict=user_id,policy_slug,policy_version`,
        req.supabaseToken!,
        {
          method: "POST",
          headers: { Prefer: "resolution=merge-duplicates,return=representation" },
          body: JSON.stringify({
            user_id: req.supabaseUserId,
            policy_slug: policySlug,
            policy_version: policyVersion,
          }),
        }
      );
      return res.status(upstream.ok ? 201 : 400).json({ ok: upstream.ok });
    } catch {
      return res.status(502).json({ ok: false, error: "Unable to record acknowledgement." });
    }
  });

  // --- DATA SUBJECT REQUESTS (DSR) ---
  router.get("/dsr", requireSupabaseAuth, async (req: AuthenticatedSupabaseRequest, res) => {
    const config = getSupabaseConfig()!;
    try {
      const upstream = await supabaseUserRest(
        config,
        `/data_subject_requests?select=*&order=created_at.desc&limit=200`,
        req.supabaseToken!
      );
      const rows = await upstream.json().catch(() => []);
      return res.json({ ok: upstream.ok, requests: upstream.ok ? rows : [] });
    } catch {
      return res.status(502).json({ ok: false, error: "Unable to load data subject requests." });
    }
  });

  router.post("/dsr", requireSupabaseAuth, async (req: AuthenticatedSupabaseRequest, res) => {
    const config = getSupabaseConfig()!;
    const body = req.body && typeof req.body === "object" ? (req.body as Record<string, unknown>) : {};
    const requestType = cleanStr(body.requestType, 32);
    const subject = cleanStr(body.subject, 200);
    const details = cleanStr(body.details, 2000);
    if (!VALID_DSR_TYPES.has(requestType) || !subject || !details) {
      return res.status(400).json({ ok: false, error: "Valid request type, subject, and details are required." });
    }

    try {
      const upstream = await supabaseUserRest(config, `/data_subject_requests`, req.supabaseToken!, {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          requester_id: req.supabaseUserId,
          request_type: requestType,
          subject,
          details,
          status: "received",
        }),
      });
      const data = await upstream.json().catch(() => null);
      if (!upstream.ok) {
        return res.status(400).json({ ok: false, error: "Unable to submit request." });
      }
      return res.status(201).json({ ok: true, request: Array.isArray(data) ? data[0] : data });
    } catch {
      return res.status(502).json({ ok: false, error: "Database error submitting request." });
    }
  });

  // --- DSR SELF-SERVICE PORTABLE DATA EXPORT (POPIA s23 / GDPR Art. 20) ---
  router.get("/dsr/export", requireSupabaseAuth, async (req: AuthenticatedSupabaseRequest, res) => {
    const config = getSupabaseConfig()!;
    const token = req.supabaseToken!;
    const userId = encodeURIComponent(req.supabaseUserId!);

    const fetchArr = async (path: string) => {
      try {
        const r = await supabaseUserRest(config, path, token);
        if (!r.ok) return [];
        const data = await r.json().catch(() => []);
        return Array.isArray(data) ? data : [];
      } catch {
        return [];
      }
    };

    const [consents, providers, acknowledgements, dsrs, notes, patients] = await Promise.all([
      fetchArr(`/consent_records?user_id=eq.${userId}&select=*`),
      fetchArr(`/authorized_providers?patient_user_id=eq.${userId}&select=*`),
      fetchArr(`/policy_acknowledgements?user_id=eq.${userId}&select=*`),
      fetchArr(`/data_subject_requests?requester_id=eq.${userId}&select=*`),
      fetchArr(`/user_notes?user_id=eq.${userId}&select=*`),
      fetchArr(`/patients?user_id=eq.${userId}&select=*`),
    ]);

    await logPrivacyEvent(
      req.supabaseUserId!,
      req.supabaseProfile!.role,
      "dsr_self_export_downloaded",
      "data_subject_export",
      req.supabaseUserId!,
      { recordCounts: { consents: consents.length, providers: providers.length, dsrs: dsrs.length, notes: notes.length, patients: patients.length } }
    );

    res.setHeader("Content-Disposition", `attachment; filename="ihealth-data-export-${new Date().toISOString().slice(0, 10)}.json"`);
    return res.json({
      exportedAt: new Date().toISOString(),
      platform: "!health",
      profile: req.supabaseProfile,
      consents,
      authorizedProviders: providers,
      policyAcknowledgements: acknowledgements,
      dataSubjectRequests: dsrs,
      notes,
      patientRecords: patients,
    });
  });

  // --- ADMIN: EXECUTE DSR ACTION (RESPECTS ACTIVE LEGAL HOLDS IN retention_schedules) ---
  router.post(
    "/admin/dsr/:id/execute",
    requireSupabaseAuth,
    requireSupabaseRole("admin"),
    async (req: AuthenticatedSupabaseRequest, res) => {
      const config = getSupabaseConfig()!;
      if (!isValidUuid(req.params.id)) {
        return res.status(400).json({ ok: false, error: "Invalid request ID." });
      }
      try {
        const dsrRes = await supabaseUserRest(
          config,
          `/data_subject_requests?id=eq.${encodeURIComponent(req.params.id)}&select=*&limit=1`,
          req.supabaseToken!
        );
        const rows = (await dsrRes.json().catch(() => [])) as Array<{
          id: string;
          requester_id: string;
          request_type: string;
          status: string;
        }>;
        if (!dsrRes.ok || !Array.isArray(rows) || rows.length === 0) {
          return res.status(404).json({ ok: false, error: "DSR not found." });
        }
        const dsr = rows[0];
        const holdsRes = await supabaseUserRest(
          config,
          `/retention_schedules?legal_hold_active=eq.true&select=record_category`,
          req.supabaseToken!
        );
        const activeHolds = holdsRes.ok ? ((await holdsRes.json().catch(() => [])) as Array<{ record_category: string }>) : [];
        if (dsr.request_type === "deletion" && Array.isArray(activeHolds) && activeHolds.length > 0) {
          return res.status(409).json({
            ok: false,
            error: `Deletion blocked by active legal retention hold on: ${activeHolds.map((h) => h.record_category).join(", ")}.`,
          });
        }

        if (dsr.request_type === "consent_withdrawal" && config.serviceRoleKey) {
          await supabaseAdminRest(
            config,
            `/consent_records?user_id=eq.${encodeURIComponent(dsr.requester_id)}&category=neq.essential_service`,
            { method: "PATCH", body: JSON.stringify({ granted: false }) }
          );
        } else if (dsr.request_type === "deletion" && config.serviceRoleKey) {
          await supabaseAdminRest(
            config,
            `/user_notes?user_id=eq.${encodeURIComponent(dsr.requester_id)}`,
            { method: "DELETE" }
          );
          await supabaseAdminRest(
            config,
            `/authorized_providers?patient_user_id=eq.${encodeURIComponent(dsr.requester_id)}`,
            { method: "DELETE" }
          );
          await supabaseAdminRest(
            config,
            `/profiles?id=eq.${encodeURIComponent(dsr.requester_id)}`,
            { method: "PATCH", body: JSON.stringify({ is_active: false, bio: null, avatar_url: null }) }
          );
        }

        const note =
          dsr.request_type === "deletion"
            ? "Account deactivated and non-retained personal artifacts purged; statutory clinical records archived under retention policy."
            : dsr.request_type === "consent_withdrawal"
            ? "All non-essential consents withdrawn."
            : "Request fulfilled and logged.";

        const patchRes = await supabaseUserRest(
          config,
          `/data_subject_requests?id=eq.${encodeURIComponent(dsr.id)}`,
          req.supabaseToken!,
          {
            method: "PATCH",
            headers: { Prefer: "return=representation" },
            body: JSON.stringify({
              status: "fulfilled",
              resolution_notes: note,
              resolved_at: new Date().toISOString(),
            }),
          }
        );
        await logPrivacyEvent(
          req.supabaseUserId!,
          req.supabaseProfile!.role,
          "dsr_executed",
          "data_subject_requests",
          dsr.id,
          { requestType: dsr.request_type }
        );
        const updated = await patchRes.json().catch(() => null);
        return res.json({ ok: patchRes.ok, request: Array.isArray(updated) ? updated[0] : updated });
      } catch {
        return res.status(502).json({ ok: false, error: "Unable to execute DSR action." });
      }
    }
  );

  // --- DSR SELF-SERVICE PORTABLE DATA EXPORT (POPIA s23 / GDPR Art. 20) ---
  router.get("/dsr/export", requireSupabaseAuth, async (req: AuthenticatedSupabaseRequest, res) => {
    const config = getSupabaseConfig()!;
    const token = req.supabaseToken!;
    const userId = encodeURIComponent(req.supabaseUserId!);

    const fetchArr = async (path: string) => {
      try {
        const r = await supabaseUserRest(config, path, token);
        if (!r.ok) return [];
        const data = await r.json().catch(() => []);
        return Array.isArray(data) ? data : [];
      } catch {
        return [];
      }
    };

    const [consents, providers, acknowledgements, dsrs, notes, patients] = await Promise.all([
      fetchArr(`/consent_records?user_id=eq.${userId}&select=*`),
      fetchArr(`/authorized_providers?patient_user_id=eq.${userId}&select=*`),
      fetchArr(`/policy_acknowledgements?user_id=eq.${userId}&select=*`),
      fetchArr(`/data_subject_requests?requester_id=eq.${userId}&select=*`),
      fetchArr(`/user_notes?user_id=eq.${userId}&select=*`),
      fetchArr(`/patients?user_id=eq.${userId}&select=*`),
    ]);

    await logPrivacyEvent(
      req.supabaseUserId!,
      req.supabaseProfile!.role,
      "dsr_self_export_downloaded",
      "data_subject_export",
      req.supabaseUserId!,
      { recordCounts: { consents: consents.length, providers: providers.length, dsrs: dsrs.length, notes: notes.length, patients: patients.length } }
    );

    res.setHeader("Content-Disposition", `attachment; filename="ihealth-data-export-${new Date().toISOString().slice(0, 10)}.json"`);
    return res.json({
      exportedAt: new Date().toISOString(),
      platform: "!health",
      profile: req.supabaseProfile,
      consents,
      authorizedProviders: providers,
      policyAcknowledgements: acknowledgements,
      dataSubjectRequests: dsrs,
      notes,
      patientRecords: patients,
    });
  });

  // --- ADMIN: EXECUTE DSR ACTION (RESPECTS ACTIVE LEGAL HOLDS IN retention_schedules) ---
  router.post(
    "/admin/dsr/:id/execute",
    requireSupabaseAuth,
    requireSupabaseRole("admin"),
    async (req: AuthenticatedSupabaseRequest, res) => {
      const config = getSupabaseConfig()!;
      if (!isValidUuid(req.params.id)) {
        return res.status(400).json({ ok: false, error: "Invalid request ID." });
      }
      try {
        const dsrRes = await supabaseUserRest(
          config,
          `/data_subject_requests?id=eq.${encodeURIComponent(req.params.id)}&select=*&limit=1`,
          req.supabaseToken!
        );
        const rows = (await dsrRes.json().catch(() => [])) as Array<{
          id: string;
          requester_id: string;
          request_type: string;
          status: string;
        }>;
        if (!dsrRes.ok || !Array.isArray(rows) || rows.length === 0) {
          return res.status(404).json({ ok: false, error: "DSR not found." });
        }
        const dsr = rows[0];
        const holdsRes = await supabaseUserRest(
          config,
          `/retention_schedules?legal_hold_active=eq.true&select=record_category`,
          req.supabaseToken!
        );
        const activeHolds = holdsRes.ok ? ((await holdsRes.json().catch(() => [])) as Array<{ record_category: string }>) : [];
        if (dsr.request_type === "deletion" && Array.isArray(activeHolds) && activeHolds.length > 0) {
          return res.status(409).json({
            ok: false,
            error: `Deletion blocked by active legal retention hold on: ${activeHolds.map((h) => h.record_category).join(", ")}.`,
          });
        }

        if (dsr.request_type === "consent_withdrawal" && config.serviceRoleKey) {
          await supabaseAdminRest(
            config,
            `/consent_records?user_id=eq.${encodeURIComponent(dsr.requester_id)}&category=neq.essential_service`,
            { method: "PATCH", body: JSON.stringify({ granted: false }) }
          );
        } else if (dsr.request_type === "deletion" && config.serviceRoleKey) {
          await supabaseAdminRest(
            config,
            `/user_notes?user_id=eq.${encodeURIComponent(dsr.requester_id)}`,
            { method: "DELETE" }
          );
          await supabaseAdminRest(
            config,
            `/authorized_providers?patient_user_id=eq.${encodeURIComponent(dsr.requester_id)}`,
            { method: "DELETE" }
          );
          await supabaseAdminRest(
            config,
            `/profiles?id=eq.${encodeURIComponent(dsr.requester_id)}`,
            { method: "PATCH", body: JSON.stringify({ is_active: false, bio: null, avatar_url: null }) }
          );
        }

        const note =
          dsr.request_type === "deletion"
            ? "Account deactivated and non-retained personal artifacts purged; statutory clinical records archived under retention policy."
            : dsr.request_type === "consent_withdrawal"
            ? "All non-essential consents withdrawn."
            : "Request fulfilled and logged.";

        const patchRes = await supabaseUserRest(
          config,
          `/data_subject_requests?id=eq.${encodeURIComponent(dsr.id)}`,
          req.supabaseToken!,
          {
            method: "PATCH",
            headers: { Prefer: "return=representation" },
            body: JSON.stringify({
              status: "fulfilled",
              resolution_notes: note,
              resolved_at: new Date().toISOString(),
            }),
          }
        );
        await logPrivacyEvent(
          req.supabaseUserId!,
          req.supabaseProfile!.role,
          "dsr_executed",
          "data_subject_requests",
          dsr.id,
          { requestType: dsr.request_type }
        );
        const updated = await patchRes.json().catch(() => null);
        return res.json({ ok: patchRes.ok, request: Array.isArray(updated) ? updated[0] : updated });
      } catch {
        return res.status(502).json({ ok: false, error: "Unable to execute DSR action." });
      }
    }
  );

  router.patch(
    "/dsr/:id",
    requireSupabaseAuth,
    requireSupabaseRole("admin"),
    async (req: AuthenticatedSupabaseRequest, res) => {
      const config = getSupabaseConfig()!;
      if (!isValidUuid(req.params.id)) {
        return res.status(400).json({ ok: false, error: "Invalid request ID." });
      }
      const body = req.body && typeof req.body === "object" ? (req.body as Record<string, unknown>) : {};
      const status = cleanStr(body.status, 32);
      if (!VALID_DSR_STATUSES.has(status)) {
        return res.status(400).json({ ok: false, error: "Invalid DSR status." });
      }
      const updatePayload: Record<string, unknown> = {
        status,
        resolution_notes: cleanStr(body.resolutionNotes, 1500),
      };
      if (status === "fulfilled" || status === "rejected") {
        updatePayload.resolved_at = new Date().toISOString();
      }
      try {
        const upstream = await supabaseUserRest(
          config,
          `/data_subject_requests?id=eq.${encodeURIComponent(req.params.id)}`,
          req.supabaseToken!,
          {
            method: "PATCH",
            headers: { Prefer: "return=representation" },
            body: JSON.stringify(updatePayload),
          }
        );
        const data = await upstream.json().catch(() => null);
        return res.json({ ok: upstream.ok, request: Array.isArray(data) ? data[0] : data });
      } catch {
        return res.status(502).json({ ok: false, error: "Database error updating DSR." });
      }
    }
  );

  // --- SECURITY INCIDENTS ---
  router.get("/incidents", requireSupabaseAuth, async (req: AuthenticatedSupabaseRequest, res) => {
    const config = getSupabaseConfig()!;
    try {
      const upstream = await supabaseUserRest(
        config,
        `/security_incidents?select=*&order=created_at.desc&limit=200`,
        req.supabaseToken!
      );
      const rows = await upstream.json().catch(() => []);
      return res.json({ ok: upstream.ok, incidents: upstream.ok ? rows : [] });
    } catch {
      return res.status(502).json({ ok: false, error: "Unable to load security incidents." });
    }
  });

  router.post("/incidents", requireSupabaseAuth, async (req: AuthenticatedSupabaseRequest, res) => {
    const config = getSupabaseConfig()!;
    const body = req.body && typeof req.body === "object" ? (req.body as Record<string, unknown>) : {};
    const title = cleanStr(body.title, 200);
    const severity = cleanStr(body.severity, 16);
    if (!title || !VALID_INCIDENT_SEVERITIES.has(severity)) {
      return res.status(400).json({ ok: false, error: "Incident title and valid severity are required." });
    }
    const categories = Array.isArray(body.dataCategories)
      ? body.dataCategories
          .filter((c): c is string => typeof c === "string")
          .slice(0, 20)
          .map((c) => c.trim().slice(0, 80))
      : [];

    try {
      const upstream = await supabaseUserRest(config, `/security_incidents`, req.supabaseToken!, {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          reported_by: req.supabaseUserId,
          title,
          description: cleanStr(body.description, 2000),
          severity,
          data_categories: categories,
        }),
      });
      const data = await upstream.json().catch(() => null);
      if (!upstream.ok) {
        return res.status(400).json({ ok: false, error: "Unable to log security incident." });
      }
      return res.status(201).json({ ok: true, incident: Array.isArray(data) ? data[0] : data });
    } catch {
      return res.status(502).json({ ok: false, error: "Database error logging incident." });
    }
  });

  router.patch(
    "/incidents/:id",
    requireSupabaseAuth,
    requireSupabaseRole("admin"),
    async (req: AuthenticatedSupabaseRequest, res) => {
      const config = getSupabaseConfig()!;
      if (!isValidUuid(req.params.id)) {
        return res.status(400).json({ ok: false, error: "Invalid incident ID." });
      }
      const body = req.body && typeof req.body === "object" ? (req.body as Record<string, unknown>) : {};
      const status = cleanStr(body.status, 32);
      if (!VALID_INCIDENT_STATUSES.has(status)) {
        return res.status(400).json({ ok: false, error: "Invalid incident status." });
      }
      const patch: Record<string, unknown> = { status };
      if (typeof body.containmentNotes === "string") {
        patch.containment_notes = body.containmentNotes.trim().slice(0, 1500);
      }
      if (status === "regulator_notified") {
        patch.regulator_notified_at = new Date().toISOString();
      }
      try {
        const upstream = await supabaseUserRest(
          config,
          `/security_incidents?id=eq.${encodeURIComponent(req.params.id)}`,
          req.supabaseToken!,
          {
            method: "PATCH",
            headers: { Prefer: "return=representation" },
            body: JSON.stringify(patch),
          }
        );
        const data = await upstream.json().catch(() => null);
        return res.json({ ok: upstream.ok, incident: Array.isArray(data) ? data[0] : data });
      } catch {
        return res.status(502).json({ ok: false, error: "Database error updating incident." });
      }
    }
  );

  // --- IMMUTABLE HASH-CHAINED PRIVACY AUDIT LOGS (SUPER ADMIN ONLY) ---
  router.get(
    "/audit-logs",
    requireSupabaseAuth,
    requireSupabaseRole("admin"),
    async (req: AuthenticatedSupabaseRequest, res) => {
      const config = getSupabaseConfig()!;
      try {
        const upstream = await supabaseUserRest(
          config,
          `/privacy_audit_logs?select=*&order=seq.desc&limit=250`,
          req.supabaseToken!
        );
        const rows = await upstream.json().catch(() => []);
        return res.json({ ok: upstream.ok, logs: upstream.ok ? rows : [] });
      } catch {
        return res.status(502).json({ ok: false, error: "Unable to load audit trail." });
      }
    }
  );

  // --- GOVERNANCE REGISTERS (ALLOWLISTED, SUPER ADMIN ONLY) ---
  router.get(
    "/governance/:table",
    requireSupabaseAuth,
    requireSupabaseRole("admin"),
    async (req: AuthenticatedSupabaseRequest, res) => {
    const table = req.params.table;
    if (!Object.prototype.hasOwnProperty.call(GOVERNANCE_TABLE_FIELDS, table)) {
      return res.status(400).json({ ok: false, error: "Unsupported governance register." });
    }
    const config = getSupabaseConfig()!;
    try {
      const upstream = await supabaseUserRest(
        config,
        `/${encodeURIComponent(table)}?select=*&order=updated_at.desc&limit=200`,
        req.supabaseToken!
      );
      const rows = await upstream.json().catch(() => []);
      return res.json({ ok: upstream.ok, rows: upstream.ok ? rows : [] });
    } catch {
      return res.status(502).json({ ok: false, error: "Unable to load governance register." });
    }
  });

  router.post(
    "/governance/:table",
    requireSupabaseAuth,
    requireSupabaseRole("admin"),
    async (req: AuthenticatedSupabaseRequest, res) => {
      const table = req.params.table;
      const allowedFields = GOVERNANCE_TABLE_FIELDS[table];
      if (!allowedFields) {
        return res.status(400).json({ ok: false, error: "Unsupported governance register." });
      }
      const config = getSupabaseConfig()!;
      const body = req.body && typeof req.body === "object" ? (req.body as Record<string, unknown>) : {};
      const payload = pickAllowedFields(body, allowedFields);
      if (Object.keys(payload).length === 0) {
        return res.status(400).json({ ok: false, error: "No valid register fields supplied." });
      }
      try {
        const upstream = await supabaseUserRest(
          config,
          `/${encodeURIComponent(table)}`,
          req.supabaseToken!,
          {
            method: "POST",
            headers: { Prefer: "return=representation" },
            body: JSON.stringify(payload),
          }
        );
        const data = await upstream.json().catch(() => null);
        if (!upstream.ok) {
          return res.status(400).json({ ok: false, error: "Unable to add register entry." });
        }
        return res.status(201).json({ ok: true, row: Array.isArray(data) ? data[0] : data });
      } catch {
        return res.status(502).json({ ok: false, error: "Database error creating entry." });
      }
    }
  );

  router.delete(
    "/governance/:table/:id",
    requireSupabaseAuth,
    requireSupabaseRole("admin"),
    async (req: AuthenticatedSupabaseRequest, res) => {
      const table = req.params.table;
      if (!Object.prototype.hasOwnProperty.call(GOVERNANCE_TABLE_FIELDS, table)) {
        return res.status(400).json({ ok: false, error: "Unsupported governance register." });
      }
      if (!isValidUuid(req.params.id)) {
        return res.status(400).json({ ok: false, error: "Invalid entry ID." });
      }
      const config = getSupabaseConfig()!;
      try {
        const upstream = await supabaseUserRest(
          config,
          `/${encodeURIComponent(table)}?id=eq.${encodeURIComponent(req.params.id)}`,
          req.supabaseToken!,
          { method: "DELETE" }
        );
        return res.json({ ok: upstream.ok });
      } catch {
        return res.status(502).json({ ok: false, error: "Database error removing entry." });
      }
    }
  );

  router.patch(
    "/governance/:table/:id",
    requireSupabaseAuth,
    requireSupabaseRole("admin"),
    async (req: AuthenticatedSupabaseRequest, res) => {
      const table = req.params.table;
      const allowedFields = GOVERNANCE_TABLE_FIELDS[table];
      if (!allowedFields) {
        return res.status(400).json({ ok: false, error: "Unsupported governance register." });
      }
      if (!isValidUuid(req.params.id)) {
        return res.status(400).json({ ok: false, error: "Invalid entry ID." });
      }
      const config = getSupabaseConfig()!;
      const body = req.body && typeof req.body === "object" ? (req.body as Record<string, unknown>) : {};
      const payload = pickAllowedFields(body, allowedFields);
      if (Object.keys(payload).length === 0) {
        return res.status(400).json({ ok: false, error: "No valid register fields supplied." });
      }
      try {
        const upstream = await supabaseUserRest(
          config,
          `/${encodeURIComponent(table)}?id=eq.${encodeURIComponent(req.params.id)}`,
          req.supabaseToken!,
          {
            method: "PATCH",
            headers: { Prefer: "return=representation" },
            body: JSON.stringify(payload),
          }
        );
        const data = await upstream.json().catch(() => null);
        return res.json({ ok: upstream.ok, row: Array.isArray(data) ? data[0] : data });
      } catch {
        return res.status(502).json({ ok: false, error: "Database error updating entry." });
      }
    }
  );

  // Attach full clinical, operational, admin profile, batch verification & bootstrap routes
  attachClinicalSupabaseRoutes(router);

  return router;
}
