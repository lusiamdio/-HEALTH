import express from "express";
import http from "http";
import path from "path";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import {
  AuthenticatedSupabaseRequest,
  getSupabaseConfig,
  isSupabaseConfigured,
  isSupabaseAdminConfigured,
  requireSupabaseAuth,
  requireSupabaseRole,
  supabaseAdminRest,
  supabaseUserRest,
} from "./supabaseServer";
import { createSupabaseRouter } from "./supabaseRoutes";

dotenv.config();

let aiClient: GoogleGenAI | null = null;
function getAI(): GoogleGenAI | null {
  if (!aiClient && process.env.GEMINI_API_KEY) {
    try {
      aiClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    } catch (e) {
      console.error("Failed to initialize GoogleGenAI client:", e);
    }
  }
  return aiClient;
}

// In-memory sliding-window rate limiter for API protection
interface RateBucket {
  count: number;
  resetAt: number;
}
const rateBuckets = new Map<string, RateBucket>();

function createRateLimiter(options: { windowMs: number; maxRequests: number; keyPrefix: string }) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    // Always use Express-resolved req.ip (never trust raw caller-supplied X-Forwarded-For headers)
    const authUserId = (req as AuthenticatedSupabaseRequest).supabaseUserId;
    const clientIp = req.ip || req.socket.remoteAddress || "unknown";
    const key = authUserId
      ? `${options.keyPrefix}:uid:${authUserId}`
      : `${options.keyPrefix}:ip:${clientIp}`;
    const now = Date.now();

    let bucket = rateBuckets.get(key);
    if (!bucket || now >= bucket.resetAt) {
      bucket = { count: 0, resetAt: now + options.windowMs };
      rateBuckets.set(key, bucket);
    }

    bucket.count += 1;
    const remaining = Math.max(0, options.maxRequests - bucket.count);
    res.setHeader("X-RateLimit-Limit", String(options.maxRequests));
    res.setHeader("X-RateLimit-Remaining", String(remaining));

    if (bucket.count > options.maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
      res.setHeader("Retry-After", String(retryAfterSec));
      return res.status(429).json({
        ok: false,
        error: "Too many requests. Please wait a moment and try again.",
        retryAfterSeconds: retryAfterSec,
      });
    }

    // Periodic cleanup when map grows large
    if (rateBuckets.size > 5000) {
      for (const [k, v] of rateBuckets.entries()) {
        if (now >= v.resetAt) rateBuckets.delete(k);
      }
    }

    next();
  };
}

// Server-issued WebAuthn challenge store (TTL 5 minutes, single-use)
const pendingWebAuthnChallenges = new Map<string, { expiresAt: number; userId: string }>();
const CHALLENGE_TTL_MS = 5 * 60 * 1000;

// --- DHIS2 Interoperability Helpers (Personal Access Token: Authorization: ApiToken <token>) ---
const DHIS2_ALLOWED_RESOURCES = new Set([
  "organisationUnits",
  "dataElements",
  "dataSets",
  "programs",
]);
const DHIS2_ALLOWED_ID_SCHEMES = new Set(["UID", "CODE", "NAME", "ATTRIBUTE"]);
const DHIS2_JOB_ID_RE = /^[A-Za-z0-9_-]{4,64}$/;
const DHIS2_UID_RE = /^[A-Za-z0-9_.-]{1,64}$/;

interface Dhis2PreviewJob {
  id: string;
  status: "COMPLETED" | "ERROR";
  createdAt: string;
  stats: { created: number; updated: number; deleted: number; ignored: number; total: number };
  validationReport: { errorReports: Array<{ message: string }>; warningReports: Array<{ message: string }> };
}
const dhis2PreviewJobs = new Map<string, Dhis2PreviewJob>();
const dhis2PreviewDataValues: Array<{
  dataSet: string;
  period: string;
  orgUnit: string;
  valueCount: number;
  importedAt: string;
}> = [];

function getDhis2Config(): { apiBase: string; token: string; host: string } | null {
  const rawUrl = (process.env.DHIS2_API_URL || "").trim();
  const token = (process.env.DHIS2_API_TOKEN || "").trim();
  if (!rawUrl || !token) return null;

  try {
    const parsed = new URL(rawUrl);
    const isLocalDev = process.env.NODE_ENV !== "production";
    if (parsed.protocol !== "https:" && !(isLocalDev && parsed.protocol === "http:")) {
      return null;
    }
    const hostname = parsed.hostname.toLowerCase();
    // Block link-local cloud metadata endpoints
    if (hostname === "169.254.169.254" || hostname === "metadata.google.internal") {
      return null;
    }
    const cleanPath = parsed.pathname.replace(/\/+$/, "").replace(/\/api$/i, "");
    return {
      apiBase: `${parsed.origin}${cleanPath}/api`,
      token,
      host: parsed.host,
    };
  } catch {
    return null;
  }
}

async function dhis2Request(
  config: { apiBase: string; token: string },
  endpointPath: string,
  init: RequestInit = {}
): Promise<Response> {
  const url = `${config.apiBase}${endpointPath}`;
  const headers = new Headers(init.headers);
  headers.set("Authorization", `ApiToken ${config.token}`);
  headers.set("Accept", "application/json");
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  return fetch(url, {
    ...init,
    headers,
    signal: AbortSignal.timeout(15_000),
  });
}

function getPreviewDhis2Metadata(resource: string) {
  switch (resource) {
    case "organisationUnits":
      return [
        { id: "DiszpKrYNg8", code: "OU_KE_NBO_01", displayName: "Kenyatta National Hospital (Preview)" },
        { id: "YuQRtpLP10I", code: "OU_KE_KBR_04", displayName: "Kibera Health Centre Sector 4 (Preview)" },
        { id: "vWbkYPRmKyS", code: "OU_KE_TRK_02", displayName: "Turkana Sub-County Clinic (Preview)" },
      ];
    case "dataElements":
      return [
        { id: "fbfJHSPpQDg", code: "DE_MAL_POS", displayName: "Malaria RDT Positive Cases" },
        { id: "cYeuwXTCPkU", code: "DE_ANC_1", displayName: "ANC 1st Visit Attendance" },
        { id: "qrur9Dvnyt5", code: "DE_AGE_YRS", displayName: "Patient Age (Years)" },
      ];
    case "dataSets":
      return [
        { id: "pBOMPrpg1QX", code: "DS_MTH_PHC", displayName: "Monthly Primary Health Care Report" },
        { id: "lyLU2wR22tC", code: "DS_WKL_EPI", displayName: "Weekly Epidemic Surveillance Summary" },
      ];
    case "programs":
    default:
      return [
        { id: "IpHINAT79UW", code: "PRG_MAT_CHLD", displayName: "Maternal & Child Health Tracker" },
        { id: "eBAyeGv0exc", code: "PRG_CHW_VIS", displayName: "CHW Household Screening Events" },
      ];
  }
}

// In-memory sync ledger for preview runtime (replace with persistent DB via DATABASE_URL before launch)
interface SyncMutationRecord {
  mutationId: string;
  entityType: string;
  entityId: string;
  operation: "upsert" | "delete";
  payload: unknown;
  clientUpdatedAt: string;
  actorRole?: string;
  actorName?: string;
  version?: number;
}

interface StoredSyncEntry extends SyncMutationRecord {
  serverRevision: number;
  serverReceivedAt: string;
  batchId: string;
}

interface SyncBatchReceipt {
  batchId: string;
  revision: number;
  recordCount: number;
  acceptedCount: number;
  deduplicatedCount: number;
  byteSize: number;
  sha256Hash: string;
  timestamp: string;
  destinationNode: string;
}

let syncRevision = 0;
const seenMutationIds = new Set<string>();
const syncedLedger = new Map<string, StoredSyncEntry>();
const syncReceipts: SyncBatchReceipt[] = [];
const MAX_RECEIPTS = 100;
const MAX_SYNC_BATCH = 200;

function sanitizeText(value: unknown, maxLen = 2000): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}

function parseJsonSafe(raw: string): Record<string, unknown> | null {
  try {
    const cleaned = raw
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();
    const parsed = JSON.parse(cleaned);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

// Strip common personal identifiers before sending free-text health inputs to an external AI processor
function scrubIdentifiers(text: string): string {
  return text
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[EMAIL_REDACTED]")
    .replace(/\+?\d[\d\s\-()]{7,}\d/g, "[PHONE_REDACTED]")
    .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, "[ID_REDACTED]")
    .replace(/\b(NHI|ID|MRN|LIC|PASSPORT)[:\s#-]*[A-Z0-9-]{4,}\b/gi, "[HEALTH_ID_REDACTED]");
}

async function writeServerAuditLog(
  table: "privacy_audit_logs" | "security_audit_logs",
  entry: {
    actor_id?: string | null;
    actor_role?: string | null;
    event_type: string;
    resource_type: string;
    resource_id?: string | null;
    details?: Record<string, unknown>;
  }
): Promise<void> {
  const sbCfg = getSupabaseConfig();
  if (!sbCfg?.serviceRoleKey) return;
  try {
    const payload =
      table === "security_audit_logs"
        ? {
            actor_id: entry.actor_id || null,
            actor_role: entry.actor_role || null,
            action: entry.event_type,
            resource_type: entry.resource_type,
            resource_id: entry.resource_id || null,
            metadata: entry.details || {},
          }
        : {
            actor_id: entry.actor_id || null,
            actor_role: entry.actor_role || null,
            event_type: entry.event_type,
            resource_type: entry.resource_type,
            resource_id: entry.resource_id || null,
            details: entry.details || {},
          };
    await supabaseAdminRest(sbCfg, `/${table}`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  } catch {
    // Non-blocking audit telemetry failure must never leak secrets
  }
}

const FIXED_EMAIL_TEMPLATES: Record<string, { subject: string; body: (name: string) => string }> = {
  welcome: {
    subject: "Welcome to !health",
    body: (name) =>
      `Hello ${name},\n\nYour !health account is active. You can sign in anytime to manage your care workspace and privacy preferences.\n\n— !health Platform`,
  },
  security_alert: {
    subject: "!health Security Notice",
    body: (name) =>
      `Hello ${name},\n\nA security-relevant action was performed on your !health account. If you did not initiate this action, please reset your password immediately.\n\n— !health Security Office`,
  },
  dsr_update: {
    subject: "!health Privacy Request Update",
    body: (name) =>
      `Hello ${name},\n\nThere is an update to your data privacy request. Sign in to the Privacy & Data Governance Centre to review the latest status.\n\n— !health Privacy Office`,
  },
};

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.set("trust proxy", 1);
  app.disable("x-powered-by");
  app.use(express.json({ limit: "2mb" }));

  // Baseline security headers including CSP (avoid X-Frame-Options for embedded preview compatibility)
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "camera=(self), microphone=(self), geolocation=(self)");
    if (process.env.NODE_ENV === "production") {
      res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
      res.setHeader(
        "Content-Security-Policy",
        "default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com 'unsafe-inline'; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; connect-src 'self' https:; object-src 'none'; base-uri 'self'; form-action 'self'"
      );
    }
    next();
  });

  // Structured API request logger (excludes bodies, headers, tokens, and PII)
  app.use("/api", (req, res, next) => {
    const startedAt = Date.now();
    res.on("finish", () => {
      const durationMs = Date.now() - startedAt;
      const entry = {
        ts: new Date().toISOString(),
        level: res.statusCode >= 500 ? "error" : res.statusCode >= 400 ? "warn" : "info",
        method: req.method,
        path: req.path,
        status: res.statusCode,
        durationMs,
      };
      console.log(JSON.stringify(entry));
    });
    next();
  });

  // Route-scoped rate limiters
  const aiLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 25, keyPrefix: "ai" });
  const authLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 30, keyPrefix: "auth" });
  const syncLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 120, keyPrefix: "sync" });
  const dhis2Limiter = createRateLimiter({ windowMs: 60_000, maxRequests: 40, keyPrefix: "dhis2" });

  // Mount Supabase Auth, Profile, Role Approvals, Consent, DSR, Incident & Governance routes
  app.use("/api/supabase", createSupabaseRouter(authLimiter));

  // Health & integration readiness endpoint (booleans only, never exposes secrets)
  app.get("/api/health", (_req, res) => {
    const supabaseReady = isSupabaseConfigured();
    const supabaseAdminReady = isSupabaseAdminConfigured();
    res.json({
      status: "ok",
      platform: "!health",
      timestamp: new Date().toISOString(),
      syncRevision,
      integrations: {
        aiConfigured: Boolean(process.env.GEMINI_API_KEY),
        databaseConfigured: Boolean(process.env.DATABASE_URL || supabaseReady),
        supabaseConfigured: supabaseReady,
        supabaseAdminConfigured: supabaseAdminReady,
        emailConfigured: Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM),
        webauthnOriginConfigured: Boolean(process.env.WEBAUTHN_RP_ID && process.env.WEBAUTHN_ORIGIN),
        paymentsConfigured: Boolean(
          (process.env.MPESA_CONSUMER_KEY && process.env.MPESA_CONSUMER_SECRET) ||
            process.env.FLUTTERWAVE_SECRET_KEY
        ),
        smsConfigured: Boolean(
          process.env.TWILIO_ACCOUNT_SID &&
            process.env.TWILIO_AUTH_TOKEN &&
            process.env.TWILIO_FROM_NUMBER
        ),
        interoperabilityConfigured: Boolean(
          (process.env.DHIS2_API_URL && process.env.DHIS2_API_TOKEN) ||
            (process.env.FHIR_SERVER_URL && process.env.FHIR_API_KEY)
        ),
        monitoringConfigured: Boolean(process.env.SENTRY_DSN),
      },
    });
  });

  // Server-issued WebAuthn challenge endpoint (authenticated only)
  app.post("/api/auth/webauthn/challenge", authLimiter, requireSupabaseAuth, async (req: AuthenticatedSupabaseRequest, res) => {
    const body = req.body && typeof req.body === "object" ? (req.body as Record<string, unknown>) : {};
    const userId = req.supabaseUserId!;
    const purpose = body?.purpose === "register" ? "register" : "authenticate";
    const challengeHex = crypto.randomBytes(32).toString("hex");
    const now = Date.now();
    const expiresAt = now + CHALLENGE_TTL_MS;
    const expiresIso = new Date(expiresAt).toISOString();

    const sbCfg = getSupabaseConfig();
    if (sbCfg?.serviceRoleKey) {
      try {
        await supabaseAdminRest(sbCfg, "/webauthn_challenges", {
          method: "POST",
          body: JSON.stringify({
            challenge: challengeHex,
            user_id: userId,
            purpose,
            expires_at: expiresIso,
          }),
        });
      } catch (err) {
        console.warn("WebAuthn DB challenge store error:", err);
      }
    }

    for (const [key, val] of pendingWebAuthnChallenges.entries()) {
      if (now >= val.expiresAt) pendingWebAuthnChallenges.delete(key);
    }
    pendingWebAuthnChallenges.set(challengeHex, { expiresAt, userId });

    return res.json({
      ok: true,
      challengeHex,
      rpId: process.env.WEBAUTHN_RP_ID || req.hostname || "localhost",
      expiresAt: expiresIso,
    });
  });

  // Fail closed: challenge-only verification cannot authenticate a user without full COSE signature verification
  app.post("/api/auth/webauthn/verify-challenge", authLimiter, (_req, res) => {
    return res.status(501).json({
      ok: false,
      verified: false,
      error: "Full server-side passkey signature verification is not enabled. Sign in with your email and password.",
    });
  });

  // Transactional email dispatch: strictly authenticated, fixed templates only, sent only to caller's verified profile email
  app.post(
    "/api/email/dispatch",
    authLimiter,
    requireSupabaseAuth,
    requireSupabaseRole("admin", "doctor", "government"),
    async (req: AuthenticatedSupabaseRequest, res) => {
      const body = req.body && typeof req.body === "object" ? (req.body as Record<string, unknown>) : {};
      const templateId = sanitizeText(body.templateId, 40);
      const template = FIXED_EMAIL_TEMPLATES[templateId];
      if (!template) {
        return res.status(400).json({
          ok: false,
          error: "Unsupported email template.",
        });
      }

      const recipient = req.supabaseProfile!.email.toLowerCase();
      if (!isValidEmail(recipient)) {
        return res.status(400).json({ ok: false, error: "Profile email is invalid." });
      }

      const apiKey = process.env.RESEND_API_KEY;
      const from = process.env.EMAIL_FROM;
      if (!apiKey || !from) {
        return res.status(503).json({
          ok: false,
          delivered: false,
          error: "Email delivery service is not configured.",
        });
      }

      try {
        const response = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from,
            to: [recipient],
            subject: template.subject,
            text: template.body(req.supabaseProfile!.full_name || "User"),
          }),
        });

        if (!response.ok) {
          return res.status(502).json({
            ok: false,
            delivered: false,
            error: "Upstream email provider rejected the request.",
          });
        }

        const data = (await response.json()) as { id?: string };
        await writeServerAuditLog("security_audit_logs", {
          actor_id: req.supabaseUserId,
          actor_role: req.supabaseProfile!.role,
          event_type: "email_template_sent",
          resource_type: "email",
          resource_id: data.id || templateId,
          details: { templateId },
        });
        return res.json({ ok: true, delivered: true, mode: "resend", emailId: data.id || null });
      } catch (err) {
        console.error("Email dispatch error:", err);
        return res.status(502).json({
          ok: false,
          delivered: false,
          error: "Unable to reach email provider.",
        });
      }
    }
  );

  // --- DHIS2 Interoperability Proxy Endpoints (Government & Super Admin only) ---
  app.get("/api/dhis2/status", requireSupabaseAuth, requireSupabaseRole("government", "admin"), dhis2Limiter, async (req: AuthenticatedSupabaseRequest, res) => {
    const config = getDhis2Config();
    if (!config) {
      return res.json({
        ok: true,
        configured: false,
        mode: "preview",
        host: null,
        authScheme: "ApiToken",
        previewImports: {
          dataValueSets: dhis2PreviewDataValues.length,
          trackerJobs: dhis2PreviewJobs.size,
        },
        message: "Add DHIS2_API_URL and DHIS2_API_TOKEN in Settings -> Secrets to enable live sync.",
      });
    }

    const shouldProbe = req.query.probe === "true";
    if (!shouldProbe) {
      return res.json({
        ok: true,
        configured: true,
        mode: "live",
        host: config.host,
        authScheme: "ApiToken",
      });
    }

    try {
      const response = await dhis2Request(config, "/system/info?fields=version,revision,serverDate,systemName");
      if (!response.ok) {
        return res.status(502).json({
          ok: false,
          configured: true,
          mode: "live",
          host: config.host,
          error: `DHIS2 server responded with HTTP ${response.status}.`,
        });
      }
      const info = (await response.json()) as Record<string, unknown>;
      return res.json({
        ok: true,
        configured: true,
        mode: "live",
        host: config.host,
        systemInfo: {
          version: info.version || null,
          systemName: info.systemName || null,
          serverDate: info.serverDate || null,
        },
      });
    } catch {
      return res.status(502).json({
        ok: false,
        configured: true,
        mode: "live",
        host: config.host,
        error: "Unable to reach configured DHIS2 instance.",
      });
    }
  });

  app.get("/api/dhis2/metadata", requireSupabaseAuth, requireSupabaseRole("government", "admin"), dhis2Limiter, async (req: AuthenticatedSupabaseRequest, res) => {
    const resource = sanitizeText(req.query.resource, 40) || "organisationUnits";
    if (!DHIS2_ALLOWED_RESOURCES.has(resource)) {
      return res.status(400).json({
        ok: false,
        error: "Unsupported metadata resource. Allowed: organisationUnits, dataElements, dataSets, programs.",
      });
    }

    const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 25));
    const search = sanitizeText(req.query.search, 80);
    const config = getDhis2Config();

    if (!config) {
      const items = getPreviewDhis2Metadata(resource).filter((item) =>
        !search
          ? true
          : item.displayName.toLowerCase().includes(search.toLowerCase()) ||
            item.code.toLowerCase().includes(search.toLowerCase())
      );
      return res.json({
        ok: true,
        mode: "preview",
        resource,
        items,
      });
    }

    try {
      const params = new URLSearchParams({
        fields: "id,code,displayName",
        pageSize: String(pageSize),
      });
      if (search) {
        params.append("filter", `displayName:ilike:${search}`);
      }
      const response = await dhis2Request(config, `/${resource}?${params.toString()}`);
      if (!response.ok) {
        return res.status(502).json({
          ok: false,
          mode: "live",
          error: `DHIS2 metadata request returned HTTP ${response.status}.`,
        });
      }
      const payload = (await response.json()) as Record<string, unknown>;
      const items = Array.isArray(payload[resource]) ? payload[resource] : [];
      return res.json({
        ok: true,
        mode: "live",
        resource,
        items,
      });
    } catch {
      return res.status(502).json({
        ok: false,
        mode: "live",
        error: "Unable to fetch metadata from DHIS2 instance.",
      });
    }
  });

  app.get("/api/dhis2/data-value-sets", requireSupabaseAuth, requireSupabaseRole("government", "admin"), dhis2Limiter, async (req: AuthenticatedSupabaseRequest, res) => {
    const dataSet = sanitizeText(req.query.dataSet, 64);
    const period = sanitizeText(req.query.period, 32);
    const orgUnit = sanitizeText(req.query.orgUnit, 64);

    if (!DHIS2_UID_RE.test(dataSet) || !DHIS2_UID_RE.test(period) || !DHIS2_UID_RE.test(orgUnit)) {
      return res.status(400).json({
        ok: false,
        error: "Valid dataSet, period, and orgUnit query parameters are required.",
      });
    }

    const config = getDhis2Config();
    if (!config) {
      return res.json({
        ok: true,
        mode: "preview",
        dataSet,
        period,
        orgUnit,
        dataValues: [],
        recentPreviewBatches: dhis2PreviewDataValues.slice(0, 10),
      });
    }

    try {
      const params = new URLSearchParams({ dataSet, period, orgUnit });
      const response = await dhis2Request(config, `/dataValueSets?${params.toString()}`);
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        return res.status(502).json({
          ok: false,
          mode: "live",
          error: `DHIS2 returned HTTP ${response.status} while reading dataValueSets.`,
        });
      }
      return res.json({ ok: true, mode: "live", data });
    } catch {
      return res.status(502).json({ ok: false, mode: "live", error: "Failed to read DHIS2 dataValueSets." });
    }
  });

  app.post("/api/dhis2/data-value-sets", requireSupabaseAuth, requireSupabaseRole("government", "admin"), dhis2Limiter, async (req: AuthenticatedSupabaseRequest, res) => {
    const body = req.body && typeof req.body === "object" ? (req.body as Record<string, unknown>) : {};
    const dataSet = sanitizeText(body.dataSet, 64);
    const period = sanitizeText(body.period, 32);
    const orgUnit = sanitizeText(body.orgUnit, 64);
    const completeDate = sanitizeText(body.completeDate, 32) || new Date().toISOString().slice(0, 10);
    const rawValues = body.dataValues;

    if (!DHIS2_UID_RE.test(dataSet) || !DHIS2_UID_RE.test(period) || !DHIS2_UID_RE.test(orgUnit)) {
      return res.status(400).json({
        ok: false,
        error: "Valid dataSet, period, and orgUnit identifiers are required.",
      });
    }

    if (!Array.isArray(rawValues) || rawValues.length === 0 || rawValues.length > 500) {
      return res.status(400).json({
        ok: false,
        error: "dataValues must be a non-empty array with at most 500 entries.",
      });
    }

    const dataValues = rawValues
      .map((entry) => {
        if (!entry || typeof entry !== "object") return null;
        const rec = entry as Record<string, unknown>;
        const dataElement = sanitizeText(rec.dataElement, 64);
        const categoryOptionCombo = sanitizeText(rec.categoryOptionCombo, 64) || undefined;
        const value = sanitizeText(String(rec.value ?? ""), 128);
        if (!DHIS2_UID_RE.test(dataElement) || !value) return null;
        return { dataElement, ...(categoryOptionCombo ? { categoryOptionCombo } : {}), value };
      })
      .filter((v): v is NonNullable<typeof v> => v !== null);

    if (dataValues.length === 0) {
      return res.status(400).json({ ok: false, error: "No valid dataElement/value rows found." });
    }

    const payload = { dataSet, completeDate, period, orgUnit, dataValues };
    const config = getDhis2Config();

    if (!config) {
      const digest = crypto.createHash("sha256").update(JSON.stringify(payload)).digest("hex");
      dhis2PreviewDataValues.unshift({
        dataSet,
        period,
        orgUnit,
        valueCount: dataValues.length,
        importedAt: new Date().toISOString(),
      });
      if (dhis2PreviewDataValues.length > 50) dhis2PreviewDataValues.length = 50;

      return res.json({
        ok: true,
        mode: "preview",
        sha256Hash: digest,
        summary: {
          status: "SUCCESS",
          importCount: { imported: dataValues.length, updated: 0, ignored: 0, deleted: 0 },
          description: `Validated ${dataValues.length} aggregate value(s) in preview mode (set DHIS2_API_URL and DHIS2_API_TOKEN for live delivery).`,
        },
      });
    }

    try {
      const response = await dhis2Request(config, "/dataValueSets", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        return res.status(502).json({
          ok: false,
          mode: "live",
          error: `DHIS2 dataValueSets import rejected (HTTP ${response.status}).`,
        });
      }
      await writeServerAuditLog("security_audit_logs", {
        actor_id: req.supabaseUserId,
        actor_role: req.supabaseProfile!.role,
        event_type: "dhis2_data_value_set_pushed",
        resource_type: "dhis2_data_value_sets",
        resource_id: `${dataSet}:${period}:${orgUnit}`,
        details: { valueCount: dataValues.length, mode: "live" },
      });
      return res.json({
        ok: true,
        mode: "live",
        summary: result,
      });
    } catch {
      return res.status(502).json({
        ok: false,
        mode: "live",
        error: "Unable to push aggregate dataValueSet to DHIS2.",
      });
    }
  });

  app.post("/api/dhis2/tracker/import", requireSupabaseAuth, requireSupabaseRole("government", "admin"), dhis2Limiter, async (req: AuthenticatedSupabaseRequest, res) => {
    const body = req.body && typeof req.body === "object" ? (req.body as Record<string, unknown>) : {};
    const rawEvents = Array.isArray(body.events) ? body.events : [];
    const rawTrackedEntities = Array.isArray(body.trackedEntities) ? body.trackedEntities : [];
    const rawEnrollments = Array.isArray(body.enrollments) ? body.enrollments : [];
    const totalItems = rawEvents.length + rawTrackedEntities.length + rawEnrollments.length;

    if (totalItems === 0) {
      return res.status(400).json({
        ok: false,
        error: "Provide at least one item in events, trackedEntities, or enrollments.",
      });
    }
    if (totalItems > 200) {
      return res.status(413).json({
        ok: false,
        error: "Tracker batch exceeds the maximum size of 200 objects.",
      });
    }

    // Strict payload shape validation for DHIS2 Tracker imports
    const sanitizeDataValues = (rawDvs: unknown) => {
      if (!Array.isArray(rawDvs)) return [];
      return rawDvs
        .filter((dv): dv is Record<string, unknown> => Boolean(dv && typeof dv === "object"))
        .slice(0, 100)
        .map((dv) => ({
          dataElement: sanitizeText(dv.dataElement, 64),
          value: sanitizeText(String(dv.value ?? ""), 200),
        }))
        .filter((dv) => DHIS2_UID_RE.test(dv.dataElement) && dv.value.length > 0);
    };

    const events = rawEvents
      .filter((e): e is Record<string, unknown> => Boolean(e && typeof e === "object"))
      .map((e) => {
        const program = sanitizeText(e.program, 64);
        const orgUnit = sanitizeText(e.orgUnit, 64);
        const occurredAt = sanitizeText(e.occurredAt || e.eventDate, 32);
        if (!DHIS2_UID_RE.test(program) || !DHIS2_UID_RE.test(orgUnit)) return null;
        return {
          program,
          orgUnit,
          ...(occurredAt ? { occurredAt } : {}),
          status: sanitizeText(e.status, 24) || "COMPLETED",
          dataValues: sanitizeDataValues(e.dataValues),
        };
      })
      .filter((e): e is NonNullable<typeof e> => e !== null);

    if (rawEvents.length > 0 && events.length === 0) {
      return res.status(400).json({
        ok: false,
        error: "Each tracker event requires valid program and orgUnit identifiers.",
      });
    }

    const asyncMode = req.query.async !== "false";
    const orgUnitIdScheme = sanitizeText(req.query.orgUnitIdScheme, 16).toUpperCase() || "UID";
    const dataElementIdScheme = sanitizeText(req.query.dataElementIdScheme, 16).toUpperCase() || "UID";

    if (!DHIS2_ALLOWED_ID_SCHEMES.has(orgUnitIdScheme) || !DHIS2_ALLOWED_ID_SCHEMES.has(dataElementIdScheme)) {
      return res.status(400).json({
        ok: false,
        error: "Invalid idScheme. Allowed: UID, CODE, NAME, ATTRIBUTE.",
      });
    }

    const trackerPayload: Record<string, unknown> = {};
    if (events.length) trackerPayload.events = events;
    if (rawTrackedEntities.length || rawEnrollments.length) {
      return res.status(400).json({
        ok: false,
        error: "Only validated aggregate events are permitted through this proxy.",
      });
    }

    const config = getDhis2Config();
    if (!config) {
      const jobId = `d2job_${Date.now().toString(36)}_${crypto.randomBytes(3).toString("hex")}`;
      const sha256Hash = crypto.createHash("sha256").update(JSON.stringify(trackerPayload)).digest("hex");
      dhis2PreviewJobs.set(jobId, {
        id: jobId,
        status: "COMPLETED",
        createdAt: new Date().toISOString(),
        stats: { created: totalItems, updated: 0, deleted: 0, ignored: 0, total: totalItems },
        validationReport: { errorReports: [], warningReports: [] },
      });
      if (dhis2PreviewJobs.size > 100) {
        const oldestKey = dhis2PreviewJobs.keys().next().value;
        if (oldestKey) dhis2PreviewJobs.delete(oldestKey);
      }

      return res.status(asyncMode ? 202 : 200).json({
        ok: true,
        mode: "preview",
        async: asyncMode,
        jobId,
        sha256Hash,
        statusUrl: `/api/dhis2/tracker/jobs/${jobId}`,
        stats: { created: totalItems, updated: 0, deleted: 0, ignored: 0, total: totalItems },
        message: "Tracker payload validated in preview mode (configure DHIS2 secrets for live import).",
      });
    }

    try {
      const params = new URLSearchParams({
        async: String(asyncMode),
        orgUnitIdScheme,
        dataElementIdScheme,
      });
      const response = await dhis2Request(config, `/tracker?${params.toString()}`, {
        method: "POST",
        body: JSON.stringify(trackerPayload),
      });
      const result = (await response.json().catch(() => ({}))) as {
        status?: string;
        response?: { id?: string; location?: string };
        stats?: unknown;
        validationReport?: unknown;
      };

      if (!response.ok) {
        return res.status(502).json({
          ok: false,
          mode: "live",
          error: `DHIS2 Tracker import rejected (HTTP ${response.status}).`,
        });
      }

      const jobId = result?.response?.id || null;
      await writeServerAuditLog("security_audit_logs", {
        actor_id: req.supabaseUserId,
        actor_role: req.supabaseProfile!.role,
        event_type: "dhis2_tracker_import",
        resource_type: "dhis2_tracker",
        resource_id: jobId || "batch",
        details: { eventCount: events.length, orgUnitIdScheme, dataElementIdScheme, mode: "live" },
      });
      return res.status(asyncMode ? 202 : 200).json({
        ok: true,
        mode: "live",
        async: asyncMode,
        jobId,
        statusUrl: jobId ? `/api/dhis2/tracker/jobs/${jobId}` : null,
        status: result.status || "OK",
        stats: result.stats || null,
        validationReport: result.validationReport || null,
      });
    } catch {
      return res.status(502).json({
        ok: false,
        mode: "live",
        error: "Unable to reach DHIS2 Tracker import endpoint.",
      });
    }
  });

  app.get("/api/dhis2/tracker/jobs/:jobId", requireSupabaseAuth, requireSupabaseRole("government", "admin"), dhis2Limiter, async (req: AuthenticatedSupabaseRequest, res) => {
    const jobId = sanitizeText(req.params.jobId, 64);
    if (!DHIS2_JOB_ID_RE.test(jobId)) {
      return res.status(400).json({ ok: false, error: "Invalid job ID format." });
    }

    const config = getDhis2Config();
    if (!config) {
      const job = dhis2PreviewJobs.get(jobId);
      if (!job) {
        return res.status(404).json({ ok: false, mode: "preview", error: "Preview import job not found." });
      }
      return res.json({ ok: true, mode: "preview", job });
    }

    try {
      const response = await dhis2Request(config, `/tracker/jobs/${encodeURIComponent(jobId)}/report`);
      const report = await response.json().catch(() => null);
      if (!response.ok) {
        return res.status(response.status === 404 ? 404 : 502).json({
          ok: false,
          mode: "live",
          error: `DHIS2 job report returned HTTP ${response.status}.`,
        });
      }
      return res.json({ ok: true, mode: "live", job: report });
    } catch {
      return res.status(502).json({
        ok: false,
        mode: "live",
        error: "Unable to retrieve DHIS2 tracker job report.",
      });
    }
  });

  // Sync status endpoint (authenticated only, never exposes global counts to anonymous callers)
  app.get("/api/sync/status", requireSupabaseAuth, syncLimiter, async (req: AuthenticatedSupabaseRequest, res) => {
    const sbCfg = getSupabaseConfig();
    let entityCount = 0;
    if (sbCfg && req.supabaseToken) {
      try {
        const own = await supabaseUserRest(
          sbCfg,
          `/sync_mutations?select=server_revision&order=server_revision.desc&limit=200`,
          req.supabaseToken
        );
        if (own.ok) {
          const rows = (await own.json().catch(() => [])) as unknown[];
          entityCount = Array.isArray(rows) ? rows.length : 0;
        }
      } catch {
        entityCount = 0;
      }
    }
    res.json({
      ok: true,
      platform: "!health",
      revision: syncRevision,
      entityCount,
      persistenceMode: isSupabaseAdminConfigured() ? "supabase-postgresql" : "unavailable",
      timestamp: new Date().toISOString(),
    });
  });

  // Idempotent batch sync push endpoint (authenticated, actor derived strictly from verified JWT, persisted to Postgres)
  app.post("/api/sync/push", requireSupabaseAuth, syncLimiter, async (req: AuthenticatedSupabaseRequest, res) => {
    try {
      const actorId = req.supabaseUserId!;
      const actorRole = req.supabaseProfile!.role;
      const actorName = req.supabaseProfile!.full_name || req.supabaseEmail || "Authenticated User";
      const sbCfg = getSupabaseConfig();
      if (!sbCfg) {
        return res.status(503).json({ ok: false, error: "Sync database is not configured." });
      }

      const body = req.body as {
        records?: unknown;
        clientBatchId?: unknown;
        countryCode?: unknown;
      };

      if (!Array.isArray(body?.records)) {
        return res.status(400).json({ ok: false, error: "records must be an array." });
      }

      if (body.records.length === 0) {
        return res.json({
          ok: true,
          revision: syncRevision,
          acceptedCount: 0,
          deduplicatedCount: 0,
          receipt: null,
        });
      }

      if (body.records.length > MAX_SYNC_BATCH) {
        return res.status(413).json({
          ok: false,
          error: `Batch exceeds maximum size of ${MAX_SYNC_BATCH} mutations.`,
        });
      }

      const ALLOWED_ENTITY_TYPES = new Set([
        "exchange_event",
        "patient_record",
        "queue_item",
        "chw_visit",
        "pharmacy_item",
        "lab_specimen",
        "user_profile",
      ]);

      const nowMs = Date.now();
      const nowIso = new Date(nowMs).toISOString();
      const batchId =
        sanitizeText(body.clientBatchId, 80) ||
        `BATCH-${nowMs.toString(36).toUpperCase()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
      const countryCode = sanitizeText(body.countryCode, 8).toUpperCase() || req.supabaseProfile!.country_code || "ZA";

      const mutationRows: Array<{
        mutation_id: string;
        actor_id: string;
        actor_role: string;
        entity_type: string;
        entity_id: string;
        operation: "upsert" | "delete";
        payload: unknown;
        client_updated_at: string;
      }> = [];

      let acceptedCount = 0;
      let deduplicatedCount = 0;

      for (const rawItem of body.records) {
        if (!rawItem || typeof rawItem !== "object") continue;
        const item = rawItem as Record<string, unknown>;
        const mutationId = sanitizeText(item.mutationId, 128);
        const entityType = sanitizeText(item.entityType, 64);
        const entityId = sanitizeText(item.entityId, 128);
        const operation = item.operation === "delete" ? "delete" : "upsert";
        if (!mutationId || !ALLOWED_ENTITY_TYPES.has(entityType) || !entityId) continue;

        // Clamp client timestamps so callers cannot poison last-write-wins with future dates
        const parsedClientMs = Date.parse(sanitizeText(item.clientUpdatedAt, 64));
        const safeClientIso =
          Number.isFinite(parsedClientMs) && parsedClientMs <= nowMs + 60_000
            ? new Date(parsedClientMs).toISOString()
            : nowIso;

        const scopedKey = `${actorId}:${entityType}:${entityId}`;
        if (seenMutationIds.has(`${actorId}:${mutationId}`)) {
          deduplicatedCount += 1;
          continue;
        }
        seenMutationIds.add(`${actorId}:${mutationId}`);

        const existing = syncedLedger.get(scopedKey);
        syncRevision += 1;
        syncedLedger.set(scopedKey, {
          mutationId,
          entityType,
          entityId,
          operation,
          payload: item.payload ?? null,
          clientUpdatedAt: safeClientIso,
          actorRole,
          actorName,
          version: (existing?.version || 0) + 1,
          serverRevision: syncRevision,
          serverReceivedAt: nowIso,
          batchId,
        });

        mutationRows.push({
          mutation_id: mutationId,
          actor_id: actorId,
          actor_role: actorRole,
          entity_type: entityType,
          entity_id: entityId,
          operation,
          payload: item.payload ?? {},
          client_updated_at: safeClientIso,
        });
        acceptedCount += 1;
      }

      if (mutationRows.length === 0 && deduplicatedCount === 0) {
        return res.status(400).json({ ok: false, error: "No valid sync mutations provided." });
      }

      const serialized = JSON.stringify(mutationRows);
      const byteSize = Buffer.byteLength(serialized, "utf8");
      const sha256Hash = crypto.createHash("sha256").update(serialized).digest("hex");

      // Persist mutations & SHA-256 receipt in PostgreSQL under the caller's verified JWT (RLS enforced)
      if (mutationRows.length > 0) {
        const mutRes = await supabaseUserRest(
          sbCfg,
          "/sync_mutations?on_conflict=mutation_id",
          req.supabaseToken!,
          {
            method: "POST",
            headers: { Prefer: "resolution=ignore-duplicates" },
            body: JSON.stringify(mutationRows),
          }
        );
        if (!mutRes.ok) {
          return res.status(502).json({
            ok: false,
            error: "Failed to persist sync mutations to database.",
          });
        }
      }

      const receipt: SyncBatchReceipt = {
        batchId,
        revision: syncRevision,
        recordCount: acceptedCount + deduplicatedCount,
        acceptedCount,
        deduplicatedCount,
        byteSize,
        sha256Hash,
        timestamp: nowIso,
        destinationNode: `!health ${countryCode} Regional Sync Gateway`,
      };

      const auditRes = await supabaseUserRest(sbCfg, "/sync_audit_logs", req.supabaseToken!, {
        method: "POST",
        body: JSON.stringify({
          actor_id: actorId,
          batch_id: batchId,
          record_count: receipt.recordCount,
          file_size_bytes: byteSize,
          sha256_hash: sha256Hash,
          hash_status: "VERIFIED",
          destination_node: receipt.destinationNode,
          transmission_protocol: "HTTPS-TLS1.3-SHA256",
        }),
      });
      if (!auditRes.ok) {
        console.warn("Sync audit log write failed for batch:", batchId);
      }

      await writeServerAuditLog("security_audit_logs", {
        actor_id: actorId,
        actor_role: actorRole,
        event_type: "sync_batch_pushed",
        resource_type: "sync_mutations",
        resource_id: batchId,
        details: { acceptedCount, deduplicatedCount, sha256Hash },
      });

      return res.json({
        ok: true,
        revision: syncRevision,
        acceptedCount,
        deduplicatedCount,
        receipt,
      });
    } catch (err) {
      console.error("Sync push error:", err);
      return res.status(500).json({ ok: false, error: "Failed to synchronize batch." });
    }
  });

  // Delta sync pull endpoint (authenticated, RLS-scoped to the caller or Super Admin)
  app.get("/api/sync/pull", requireSupabaseAuth, syncLimiter, async (req: AuthenticatedSupabaseRequest, res) => {
    const sinceRaw = Number(req.query.since);
    const since = Number.isFinite(sinceRaw) && sinceRaw >= 0 ? Math.floor(sinceRaw) : 0;
    const sbCfg = getSupabaseConfig();
    if (!sbCfg) {
      return res.status(503).json({ ok: false, error: "Sync database is not configured." });
    }

    try {
      const isAdmin = req.supabaseProfile!.role === "admin";
      const scopeFilter = isAdmin
        ? ""
        : `&actor_id=eq.${encodeURIComponent(req.supabaseUserId!)}`;
      const upstream = await supabaseUserRest(
        sbCfg,
        `/sync_mutations?server_revision=gt.${encodeURIComponent(String(since))}${scopeFilter}&select=server_revision,mutation_id,entity_type,entity_id,operation,payload,client_updated_at,server_received_at&order=server_revision.asc&limit=${MAX_SYNC_BATCH + 1}`,
        req.supabaseToken!
      );
      if (!upstream.ok) {
        return res.status(upstream.status).json({
          ok: false,
          error: "Unable to read synced records.",
        });
      }
      const rows = (await upstream.json().catch(() => [])) as Array<{
        server_revision: number;
        mutation_id: string;
        entity_type: string;
        entity_id: string;
        operation: "upsert" | "delete";
        payload: unknown;
        client_updated_at: string;
        server_received_at: string;
      }>;
      const safeRows = Array.isArray(rows) ? rows : [];
      const hasMore = safeRows.length > MAX_SYNC_BATCH;
      const sliced = safeRows.slice(0, MAX_SYNC_BATCH);
      const latestRev = sliced.length ? sliced[sliced.length - 1].server_revision : since;

      return res.json({
        ok: true,
        persistenceMode: "supabase-postgresql",
        revision: latestRev,
        since,
        changes: sliced.map((r) => ({
          mutationId: r.mutation_id,
          entityType: r.entity_type,
          entityId: r.entity_id,
          operation: r.operation,
          payload: r.payload,
          clientUpdatedAt: r.client_updated_at,
          serverRevision: r.server_revision,
          serverReceivedAt: r.server_received_at,
        })),
        hasMore,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      console.error("Supabase sync pull error:", err);
      return res.status(502).json({ ok: false, error: "Database error reading sync deltas." });
    }
  });

  // AI Triage API endpoint (authenticated, requires recorded ai_assisted_triage consent, scrubs identifiers)
  app.post("/api/ai/triage", requireSupabaseAuth, aiLimiter, async (req: AuthenticatedSupabaseRequest, res) => {
    try {
      const sbCfg = getSupabaseConfig()!;
      const consentRes = await supabaseUserRest(
        sbCfg,
        `/consent_records?user_id=eq.${encodeURIComponent(req.supabaseUserId!)}&category=eq.ai_assisted_triage&granted=eq.true&select=id&limit=1`,
        req.supabaseToken!
      );
      const consentRows = (await consentRes.json().catch(() => [])) as unknown[];
      if (!consentRes.ok || !Array.isArray(consentRows) || consentRows.length === 0) {
        return res.status(403).json({
          success: false,
          error: "Consent for AI-assisted triage is required before sending symptoms to the AI engine. Enable it in Privacy Centre → Consent Management.",
        });
      }

      const body = req.body && typeof req.body === "object" ? req.body : {};
      const symptoms = scrubIdentifiers(sanitizeText(body.symptoms, 1500));
      const duration = sanitizeText(body.duration, 120);
      const severityNum = Math.min(10, Math.max(1, Number(body.severity) || 5));
      const age = sanitizeText(String(body.age ?? "Adult"), 32);
      const sex = sanitizeText(body.sex, 32) || "Unspecified";
      const relevantHistory = scrubIdentifiers(sanitizeText(body.relevantHistory, 600) || "None stated");
      const vitals = body.vitals && typeof body.vitals === "object" ? body.vitals : null;
      const language = sanitizeText(body.language, 32) || "en";

      await writeServerAuditLog("privacy_audit_logs", {
        actor_id: req.supabaseUserId,
        actor_role: req.supabaseProfile!.role,
        event_type: "ai_triage_requested",
        resource_type: "ai_triage",
        details: { severityNum, language, consentVerified: true, deIdentified: true },
      });

      if (!symptoms) {
        return res.status(400).json({ success: false, error: "Symptoms description is required." });
      }

      const ai = getAI();
      if (ai) {
        try {
          const prompt = `You are the !health Clinical Triage Engine.
Evaluate the de-identified clinical inputs:
- Symptoms: ${symptoms}
- Duration: ${duration || "Not specified"}
- Severity (1-10): ${severityNum}
- Age: ${age}
- Sex: ${sex}
- Relevant History: ${relevantHistory}
- Vitals: ${vitals ? JSON.stringify(vitals) : "None provided"}
- Language: ${language}

Strict Clinical Requirements:
1. Distinguish preliminary triage guidance from a definitive medical diagnosis.
2. Determine risk category strictly as: "LOW", "MODERATE", or "HIGH".
3. If red flags exist (severe chest pain, breathing difficulty, acute cyanosis, neurological deficits, severe dehydration in infants, hemorrhaging), classify as HIGH immediately.
4. If symptoms reflect common manageable ailments without red flags, classify as LOW or MODERATE.
5. Provide clear recommended actions (e.g. Find clinic, schedule doctor review, call emergency SOS).

Respond in valid JSON format only:
{
  "risk": "LOW" | "MODERATE" | "HIGH",
  "headline": "Short title describing triage level",
  "clinicalRationale": "2-3 sentences explaining the assessment and observations",
  "recommendedAction": "Clear next step",
  "actionType": "SELF_CARE" | "CLINIC" | "EMERGENCY",
  "questionsToConsider": ["Question 1", "Question 2"],
  "disclaimer": "AI-generated triage. Not a definitive diagnosis. In case of worsening symptoms, seek immediate emergency care."
}`;

          const response = await ai.models.generateContent({
            model: "gemini-helium",
            contents: prompt,
            config: {
              responseMimeType: "application/json",
            },
          });

          if (response.text) {
            const parsed = parseJsonSafe(response.text);
            if (parsed) {
              return res.json({ success: true, triage: parsed, source: "gemini" });
            }
          }
        } catch (apiErr) {
          console.warn("Gemini triage fallback triggered:", apiErr);
        }
      }

      // Deterministic clinical heuristic fallback (offline & no-key resilience)
      const symLower = symptoms.toLowerCase();
      const isHigh =
        symLower.includes("chest pain") ||
        symLower.includes("difficulty breathing") ||
        symLower.includes("unconscious") ||
        symLower.includes("heavy bleeding") ||
        symLower.includes("seizure") ||
        severityNum >= 8;

      const isMod =
        symLower.includes("fever") ||
        symLower.includes("vomiting") ||
        symLower.includes("malaria") ||
        symLower.includes("cough") ||
        symLower.includes("rash") ||
        severityNum >= 5;

      const risk = isHigh ? "HIGH" : isMod ? "MODERATE" : "LOW";
      const headline = isHigh
        ? "Urgent Medical Attention Recommended"
        : isMod
        ? "Clinical Assessment Recommended"
        : "Routine Primary Care or Monitored Self-Care";

      const clinicalRationale = isHigh
        ? "Reported symptoms suggest acute hemodynamic or respiratory risk requiring immediate clinical evaluation."
        : isMod
        ? "Identified symptoms warrant standard in-person examination by a healthcare worker or clinician within 24-48 hours."
        : "Reported symptoms are currently non-emergent. Continue monitoring hydration, temperature, and rest.";

      const actionType = isHigh ? "EMERGENCY" : isMod ? "CLINIC" : "SELF_CARE";

      return res.json({
        success: true,
        triage: {
          risk,
          headline,
          clinicalRationale,
          recommendedAction: isHigh
            ? "Access emergency facility or dispatch community ambulance"
            : isMod
            ? "Book a consultation at your nearest community health post or clinic"
            : "Review home management guide and monitor progression",
          actionType,
          questionsToConsider: [
            "Has the symptom worsened over the last 6 hours?",
            "Are you experiencing dizziness or extreme weakness?",
          ],
          disclaimer:
            "AI-assisted clinical triage guidance. Does not substitute professional medical judgment.",
        },
        source: "clinical_engine",
      });
    } catch (err) {
      console.error("Triage endpoint error:", err);
      res.status(500).json({ success: false, error: "Failed to process triage." });
    }
  });

  // AI Navigator Conversation endpoint (authenticated, requires recorded ai_assisted_triage consent, scrubs identifiers)
  app.post("/api/ai/chat", requireSupabaseAuth, aiLimiter, async (req: AuthenticatedSupabaseRequest, res) => {
    try {
      const sbCfg = getSupabaseConfig()!;
      const consentRes = await supabaseUserRest(
        sbCfg,
        `/consent_records?user_id=eq.${encodeURIComponent(req.supabaseUserId!)}&category=eq.ai_assisted_triage&granted=eq.true&select=id&limit=1`,
        req.supabaseToken!
      );
      const consentRows = (await consentRes.json().catch(() => [])) as unknown[];
      if (!consentRes.ok || !Array.isArray(consentRows) || consentRows.length === 0) {
        return res.status(403).json({
          error: "Consent for AI-assisted triage is required. Enable it in Privacy Centre → Consent Management.",
        });
      }

      const body = req.body && typeof req.body === "object" ? req.body : {};
      const message = scrubIdentifiers(sanitizeText(body.message, 1500));
      const language = sanitizeText(body.language, 32) || "English";
      const history = Array.isArray(body.history) ? body.history.slice(-8) : [];

      if (!message) {
        return res.status(400).json({ error: "Message is required." });
      }

      await writeServerAuditLog("privacy_audit_logs", {
        actor_id: req.supabaseUserId,
        actor_role: req.supabaseProfile!.role,
        event_type: "ai_chat_requested",
        resource_type: "ai_chat",
        details: { language, consentVerified: true, deIdentified: true },
      });

      const ai = getAI();

      if (ai) {
        try {
          const systemInstruction = `You are !health's compassionate, highly competent clinical assistant.
Your role is to guide patients and community health workers with calm, clear, culturally grounded healthcare guidance.
Always maintain clarity, ask appropriate single structured follow-up questions when needed, never provide definitive medical diagnosis, and offer clear clinical escalation when red flags appear.
User language: ${language}. Respond in ${language} if requested or natural.`;

          const historyTranscript = history
            .map((entry: unknown) => {
              if (!entry || typeof entry !== "object") return "";
              const rec = entry as { role?: string; text?: string };
              return `${rec.role === "assistant" ? "Assistant" : "User"}: ${sanitizeText(rec.text, 400)}`;
            })
            .filter(Boolean)
            .join("\n");

          const prompt = historyTranscript
            ? `${systemInstruction}\n\nRecent conversation:\n${historyTranscript}\nUser: ${message}`
            : `${systemInstruction}\n\nPatient message: ${message}`;

          const response = await ai.models.generateContent({
            model: "gemini-helium",
            contents: prompt,
          });

          if (response.text) {
            return res.json({ reply: response.text, source: "gemini" });
          }
        } catch (apiErr) {
          console.warn("AI Chat fallback triggered:", apiErr);
        }
      }

      const lower = message.toLowerCase();
      let fallbackReply =
        "I understand your concern. Let us evaluate your symptoms carefully. Could you tell me if you have a fever or any difficulty breathing?";

      if (lower.includes("malaria") || lower.includes("fever") || lower.includes("chills")) {
        fallbackReply =
          "Fever and chills are common symptoms that can indicate malaria, viral infections, or bacteremia. Have you taken an RDT (Rapid Diagnostic Test), and what is your current temperature?";
      } else if (lower.includes("chest") || lower.includes("heart") || lower.includes("breath")) {
        fallbackReply =
          "Chest discomfort and breathing changes must be treated with high priority. Are you experiencing pain radiating to your arm or jaw, or feeling lightheaded? If severe, please use the Emergency SOS button immediately.";
      } else if (lower.includes("headache") || lower.includes("pain")) {
        fallbackReply =
          "Headaches can stem from dehydration, tension, eye strain, or elevated blood pressure. Has this pain started suddenly, and how many days has it persisted?";
      }

      return res.json({ reply: fallbackReply, mode: "offline_clinical_cache" });
    } catch {
      res.status(500).json({ error: "Unable to process conversation." });
    }
  });

  // Return JSON 404 for unknown API paths
  app.use("/api", (_req, res) => {
    res.status(404).json({ ok: false, error: "API route not found." });
  });

  const httpServer = http.createServer(app);
  const hmrDisabled = process.env.DISABLE_HMR === "true";

  // Vite middleware setup
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : { server: httpServer },
        ws: hmrDisabled ? false : undefined,
      },
      appType: "spa",
    });
    if (hmrDisabled) {
      app.get("/@vite/client", async (_req, res, next) => {
        try {
          const transformed = await vite.transformRequest("/@vite/client");
          if (!transformed?.code) return next();
          const patched = transformed.code
            .replaceAll(
              "await wsTransport.connect(handlers);",
              "return; /* HMR disabled via DISABLE_HMR=true */"
            )
            .replaceAll(
              "ws.send(JSON.stringify(data));",
              "if (ws && ws.readyState === 1) ws.send(JSON.stringify(data));"
            );
          res.type("application/javascript").setHeader("Cache-Control", "no-cache").send(patched);
        } catch {
          next();
        }
      });
    }
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(
      JSON.stringify({
        ts: new Date().toISOString(),
        level: "info",
        event: "server_started",
        platform: "!health",
        port: PORT,
        aiConfigured: Boolean(process.env.GEMINI_API_KEY),
        hmrEnabled: !hmrDisabled && process.env.NODE_ENV !== "production",
      })
    );
  });
}

startServer().catch((err) => {
  console.error("Failed to start !health server:", err);
});
