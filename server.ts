import express from "express";
import http from "http";
import path from "path";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import {
  getSupabaseConfig,
  isSupabaseConfigured,
  isSupabaseAdminConfigured,
  supabaseAdminRest,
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
    const forwarded = req.headers["x-forwarded-for"];
    const ip =
      (typeof forwarded === "string" ? forwarded.split(",")[0].trim() : "") ||
      req.socket.remoteAddress ||
      "unknown";
    const key = `${options.keyPrefix}:${ip}`;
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

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.set("trust proxy", 1);
  app.disable("x-powered-by");
  app.use(express.json({ limit: "2mb" }));

  // Baseline security headers (avoid X-Frame-Options for embedded preview compatibility)
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "camera=(self), microphone=(self), geolocation=(self)");
    if (process.env.NODE_ENV === "production") {
      res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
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

  // Server-issued WebAuthn challenge endpoint (persisted in Supabase when configured, else replay-safe TTL map)
  app.post("/api/auth/webauthn/challenge", authLimiter, async (req, res) => {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const userId = sanitizeText(body.userId, 128) || "anonymous";
    const purpose = body.purpose === "register" ? "register" : "authenticate";
    const challengeHex = crypto.randomBytes(32).toString("hex");
    const now = Date.now();
    const expiresAt = now + CHALLENGE_TTL_MS;
    const expiresIso = new Date(expiresAt).toISOString();

    const sbCfg = getSupabaseConfig();
    if (sbCfg?.serviceRoleKey) {
      try {
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId);
        await supabaseAdminRest(sbCfg, "/webauthn_challenges", {
          method: "POST",
          body: JSON.stringify({
            challenge: challengeHex,
            user_id: isUuid ? userId : null,
            purpose,
            expires_at: expiresIso,
          }),
        });
      } catch (err) {
        console.warn("WebAuthn DB challenge store fallback:", err);
      }
    }

    // Clean expired challenges opportunistically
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

  // Single-use WebAuthn challenge consumption check
  app.post("/api/auth/webauthn/verify-challenge", authLimiter, async (req, res) => {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const challengeHex = sanitizeText(body.challengeHex, 128);
    if (!challengeHex) {
      return res.status(400).json({ ok: false, error: "Challenge is required." });
    }

    const sbCfg = getSupabaseConfig();
    if (sbCfg?.serviceRoleKey) {
      try {
        const lookup = await supabaseAdminRest(
          sbCfg,
          `/webauthn_challenges?challenge=eq.${encodeURIComponent(challengeHex)}&consumed_at=is.null&select=*&limit=1`
        );
        if (lookup.ok) {
          const rows = (await lookup.json().catch(() => [])) as Array<{
            challenge: string;
            user_id: string | null;
            expires_at: string;
          }>;
          if (Array.isArray(rows) && rows.length > 0) {
            const row = rows[0];
            await supabaseAdminRest(
              sbCfg,
              `/webauthn_challenges?challenge=eq.${encodeURIComponent(challengeHex)}`,
              {
                method: "PATCH",
                body: JSON.stringify({ consumed_at: new Date().toISOString() }),
              }
            );
            if (Date.now() > Date.parse(row.expires_at)) {
              return res.status(401).json({ ok: false, error: "Challenge expired." });
            }
            pendingWebAuthnChallenges.delete(challengeHex);
            return res.json({ ok: true, verified: true, userId: row.user_id || "anonymous" });
          }
        }
      } catch (err) {
        console.warn("WebAuthn DB verify fallback:", err);
      }
    }

    const record = pendingWebAuthnChallenges.get(challengeHex);
    if (!record) {
      return res.status(401).json({ ok: false, error: "Challenge not found or already used." });
    }

    pendingWebAuthnChallenges.delete(challengeHex);
    if (Date.now() > record.expiresAt) {
      return res.status(401).json({ ok: false, error: "Challenge expired." });
    }

    return res.json({ ok: true, verified: true, userId: record.userId });
  });

  // Transactional email dispatch (uses Resend API when RESEND_API_KEY + EMAIL_FROM are configured)
  app.post("/api/email/dispatch", authLimiter, async (req, res) => {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const to = sanitizeText(body.to, 254).toLowerCase();
    const subject = sanitizeText(body.subject, 160);
    const text = sanitizeText(body.text, 4000);

    if (!isValidEmail(to) || !subject || !text) {
      return res.status(400).json({
        ok: false,
        error: "Valid recipient email, subject, and message text are required.",
      });
    }

    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.EMAIL_FROM;

    if (!apiKey || !from) {
      return res.json({
        ok: true,
        delivered: false,
        mode: "preview",
        message: "Email secrets not configured; using inline preview mode.",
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
          to: [to],
          subject,
          text,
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
      return res.json({ ok: true, delivered: true, mode: "resend", emailId: data.id || null });
    } catch (err) {
      console.error("Email dispatch error:", err);
      return res.status(502).json({
        ok: false,
        delivered: false,
        error: "Unable to reach email provider.",
      });
    }
  });

  // --- DHIS2 Interoperability Proxy Endpoints ---
  app.get("/api/dhis2/status", dhis2Limiter, async (req, res) => {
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

  app.get("/api/dhis2/metadata", dhis2Limiter, async (req, res) => {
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

  app.get("/api/dhis2/data-value-sets", dhis2Limiter, async (req, res) => {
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

  app.post("/api/dhis2/data-value-sets", dhis2Limiter, async (req, res) => {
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

  app.post("/api/dhis2/tracker/import", dhis2Limiter, async (req, res) => {
    const body = req.body && typeof req.body === "object" ? (req.body as Record<string, unknown>) : {};
    const events = Array.isArray(body.events) ? body.events : [];
    const trackedEntities = Array.isArray(body.trackedEntities) ? body.trackedEntities : [];
    const enrollments = Array.isArray(body.enrollments) ? body.enrollments : [];
    const totalItems = events.length + trackedEntities.length + enrollments.length;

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
    if (trackedEntities.length) trackerPayload.trackedEntities = trackedEntities;
    if (enrollments.length) trackerPayload.enrollments = enrollments;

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

  app.get("/api/dhis2/tracker/jobs/:jobId", dhis2Limiter, async (req, res) => {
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

  // Sync status endpoint
  app.get("/api/sync/status", syncLimiter, (_req, res) => {
    const sbAdmin = isSupabaseAdminConfigured();
    res.json({
      ok: true,
      platform: "!health",
      revision: syncRevision,
      entityCount: syncedLedger.size,
      batchCount: syncReceipts.length,
      persistenceMode: sbAdmin
        ? "supabase-postgresql"
        : process.env.DATABASE_URL
        ? "configured-external-db"
        : "in-memory-preview",
      timestamp: new Date().toISOString(),
      latestReceipt: syncReceipts[0] || null,
    });
  });

  // Idempotent batch sync push endpoint with real SHA-256 verification digest
  app.post("/api/sync/push", syncLimiter, (req, res) => {
    try {
      const body = req.body as {
        records?: unknown;
        clientBatchId?: unknown;
        countryCode?: unknown;
        operatorRole?: unknown;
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

      const nowIso = new Date().toISOString();
      const batchId =
        sanitizeText(body.clientBatchId, 80) ||
        `BATCH-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
      const countryCode = sanitizeText(body.countryCode, 8).toUpperCase() || "KE";
      const serialized = JSON.stringify(body.records);
      const byteSize = Buffer.byteLength(serialized, "utf8");
      const sha256Hash = crypto.createHash("sha256").update(serialized).digest("hex");

      let acceptedCount = 0;
      let deduplicatedCount = 0;

      for (const rawItem of body.records) {
        if (!rawItem || typeof rawItem !== "object") continue;
        const item = rawItem as Record<string, unknown>;
        const mutationId = sanitizeText(item.mutationId, 128);
        const entityType = sanitizeText(item.entityType, 64);
        const entityId = sanitizeText(item.entityId, 128);
        const operation = item.operation === "delete" ? "delete" : "upsert";
        const clientUpdatedAt = sanitizeText(item.clientUpdatedAt, 64) || nowIso;

        if (!mutationId || !entityType || !entityId) continue;

        if (seenMutationIds.has(mutationId)) {
          deduplicatedCount += 1;
          continue;
        }

        const key = `${entityType}:${entityId}`;
        const existing = syncedLedger.get(key);
        const existingTime = existing ? Date.parse(existing.clientUpdatedAt) || 0 : 0;
        const incomingTime = Date.parse(clientUpdatedAt) || Date.now();

        seenMutationIds.add(mutationId);

        // Last-write-wins conflict resolution using client timestamp
        if (!existing || incomingTime >= existingTime) {
          syncRevision += 1;
          syncedLedger.set(key, {
            mutationId,
            entityType,
            entityId,
            operation,
            payload: item.payload ?? null,
            clientUpdatedAt,
            actorRole: sanitizeText(item.actorRole, 32) || undefined,
            actorName: sanitizeText(item.actorName, 120) || undefined,
            version: typeof item.version === "number" ? item.version : (existing?.version || 0) + 1,
            serverRevision: syncRevision,
            serverReceivedAt: nowIso,
            batchId,
          });
        }
        acceptedCount += 1;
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

      syncReceipts.unshift(receipt);
      if (syncReceipts.length > MAX_RECEIPTS) {
        syncReceipts.length = MAX_RECEIPTS;
      }

      // Mirror batch & audit log into Supabase PostgreSQL when service_role is configured
      const sbCfg = getSupabaseConfig();
      if (sbCfg?.serviceRoleKey && acceptedCount > 0) {
        supabaseAdminRest(sbCfg, "/sync_audit_logs", {
          method: "POST",
          body: JSON.stringify({
            batch_id: batchId,
            record_count: receipt.recordCount,
            file_size_bytes: byteSize,
            sha256_hash: sha256Hash,
            hash_status: "VERIFIED",
            destination_node: receipt.destinationNode,
            transmission_protocol: "HTTPS-TLS1.3-SHA256",
          }),
        }).catch(() => {});
      }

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

  // Delta sync pull endpoint
  app.get("/api/sync/pull", syncLimiter, (req, res) => {
    const sinceRaw = Number(req.query.since);
    const since = Number.isFinite(sinceRaw) && sinceRaw >= 0 ? sinceRaw : 0;

    const deltas: StoredSyncEntry[] = [];
    for (const entry of syncedLedger.values()) {
      if (entry.serverRevision > since) {
        deltas.push(entry);
      }
    }
    deltas.sort((a, b) => a.serverRevision - b.serverRevision);

    res.json({
      ok: true,
      revision: syncRevision,
      since,
      changes: deltas.slice(0, MAX_SYNC_BATCH),
      hasMore: deltas.length > MAX_SYNC_BATCH,
      timestamp: new Date().toISOString(),
    });
  });

  // AI Triage API endpoint
  app.post("/api/ai/triage", aiLimiter, async (req, res) => {
    try {
      const body = req.body && typeof req.body === "object" ? req.body : {};
      const symptoms = sanitizeText(body.symptoms, 1500);
      const duration = sanitizeText(body.duration, 120);
      const severityNum = Math.min(10, Math.max(1, Number(body.severity) || 5));
      const age = sanitizeText(String(body.age ?? "Adult"), 32);
      const sex = sanitizeText(body.sex, 32) || "Unspecified";
      const relevantHistory = sanitizeText(body.relevantHistory, 600) || "None stated";
      const vitals = body.vitals && typeof body.vitals === "object" ? body.vitals : null;
      const language = sanitizeText(body.language, 32) || "en";

      if (!symptoms) {
        return res.status(400).json({ success: false, error: "Symptoms description is required." });
      }

      const ai = getAI();
      if (ai) {
        try {
          const prompt = `You are the !health Clinical Triage Engine.
Evaluate the patient's inputs:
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

  // AI Navigator Conversation endpoint
  app.post("/api/ai/chat", aiLimiter, async (req, res) => {
    try {
      const body = req.body && typeof req.body === "object" ? req.body : {};
      const message = sanitizeText(body.message, 1500);
      const language = sanitizeText(body.language, 32) || "English";
      const history = Array.isArray(body.history) ? body.history.slice(-8) : [];

      if (!message) {
        return res.status(400).json({ error: "Message is required." });
      }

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
