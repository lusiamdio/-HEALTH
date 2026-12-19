import express from "express";
import path from "path";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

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

// In-memory sync ledger for preview runtime (replace with persistent DB before production launch)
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

  app.disable("x-powered-by");
  app.use(express.json({ limit: "2mb" }));

  // Baseline security headers
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });

  // Health endpoint
  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      platform: "!HEALTH",
      timestamp: new Date().toISOString(),
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
      syncRevision,
    });
  });

  // Sync status endpoint
  app.get("/api/sync/status", (_req, res) => {
    res.json({
      ok: true,
      platform: "!HEALTH",
      revision: syncRevision,
      entityCount: syncedLedger.size,
      batchCount: syncReceipts.length,
      persistenceMode: "in-memory-preview",
      timestamp: new Date().toISOString(),
      latestReceipt: syncReceipts[0] || null,
    });
  });

  // Idempotent batch sync push endpoint with real SHA-256 verification digest
  app.post("/api/sync/push", (req, res) => {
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
        destinationNode: `!HEALTH ${countryCode} Regional Sync Gateway`,
      };

      syncReceipts.unshift(receipt);
      if (syncReceipts.length > MAX_RECEIPTS) {
        syncReceipts.length = MAX_RECEIPTS;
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
  app.get("/api/sync/pull", (req, res) => {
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
  app.post("/api/ai/triage", async (req, res) => {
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
          const prompt = `You are the !HEALTH Clinical Triage Engine.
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
  app.post("/api/ai/chat", async (req, res) => {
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
          const systemInstruction = `You are !HEALTH's compassionate, highly competent clinical assistant.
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

  // Vite middleware setup
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`!HEALTH server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start !HEALTH server:", err);
});
