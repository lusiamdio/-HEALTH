import express from "express";
import {
  AuthenticatedSupabaseRequest,
  getSupabaseConfig,
  isValidUuid,
  requireSupabaseAuth,
  requireSupabaseRole,
  supabaseAdminRest,
  supabaseUserRest,
  SupabaseUserRole,
} from "./supabaseServer";

const SENSITIVE_CLINICAL_RESOURCES = new Set([
  "patients",
  "patient_medications",
  "appointments",
  "clinical_timeline_events",
  "vitals_history",
  "triage_assessments",
  "chw_visits",
  "imaging_scans",
  "lab_specimens",
  "specimen_custody_logs",
  "payment_settlements",
]);

async function writeClinicalAuditLog(
  req: AuthenticatedSupabaseRequest,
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
        actor_id: req.supabaseUserId || null,
        actor_role: req.supabaseProfile?.role || null,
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

interface ResourceConfig {
  fields: string[];
  allowDelete?: boolean;
  allowPatch?: boolean;
  appendOnly?: boolean;
  orderBy?: string;
  ownerField?: string;
  restrictWriteRoles?: SupabaseUserRole[];
  restrictReadRoles?: SupabaseUserRole[];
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

const CLINICAL_RESOURCES: Record<string, ResourceConfig> = {
  facilities: {
    fields: [
      "code",
      "name",
      "facility_type",
      "country_code",
      "region",
      "latitude",
      "longitude",
      "dhis2_org_unit_id",
      "dhis2_org_unit_code",
      "is_active",
    ],
    allowPatch: true,
    allowDelete: true,
    orderBy: "name.asc",
    restrictWriteRoles: ["admin"],
  },
  user_notes: {
    fields: ["title", "category", "content", "tags"],
    allowPatch: true,
    allowDelete: true,
    orderBy: "created_at.desc",
    ownerField: "user_id",
  },
  patients: {
    fields: [
      "user_id",
      "national_health_id",
      "full_name",
      "date_of_birth",
      "age",
      "sex",
      "blood_type",
      "is_minor",
      "location",
      "country_code",
      "phone",
      "latitude",
      "longitude",
      "vitals",
      "conditions",
      "allergies",
      "immunizations",
      "emergency_contact",
      "ai_summary",
      "dhis2_tracked_entity_id",
    ],
    allowPatch: true,
    allowDelete: true,
    orderBy: "updated_at.desc",
    ownerField: "created_by",
  },
  family_guardian_links: {
    fields: ["patient_id", "relationship", "proxy_consent_allowed", "revoked_at"],
    allowPatch: true,
    orderBy: "created_at.desc",
    ownerField: "guardian_user_id",
  },
  patient_medications: {
    fields: [
      "patient_id",
      "prescribed_by",
      "name",
      "dosage",
      "frequency",
      "adherence",
      "remaining_days",
      "is_active",
    ],
    allowPatch: true,
    orderBy: "updated_at.desc",
    restrictWriteRoles: ["doctor", "pharmacist", "admin"],
  },
  appointments: {
    fields: [
      "patient_id",
      "doctor_id",
      "facility_id",
      "title",
      "appointment_type",
      "scheduled_at",
      "status",
      "fee_amount",
      "currency",
      "notes",
    ],
    allowPatch: true,
    orderBy: "scheduled_at.desc",
  },
  clinical_timeline_events: {
    fields: [
      "patient_id",
      "facility_id",
      "event_type",
      "title",
      "summary",
      "evidence_id",
      "status",
      "occurred_at",
      "sha256_hash",
    ],
    appendOnly: true,
    orderBy: "occurred_at.desc",
    ownerField: "author_id",
    restrictWriteRoles: ["doctor", "chw", "lab", "pharmacist", "admin"],
  },
  vitals_history: {
    fields: [
      "patient_id",
      "systolic",
      "diastolic",
      "heart_rate",
      "spo2",
      "blood_glucose",
      "temperature_c",
      "source",
      "recorded_at",
    ],
    appendOnly: true,
    orderBy: "recorded_at.desc",
    ownerField: "recorded_by",
  },
  triage_assessments: {
    fields: [
      "patient_id",
      "symptoms",
      "duration",
      "severity",
      "risk",
      "headline",
      "clinical_rationale",
      "recommended_action",
      "action_type",
      "source",
      "vitals",
    ],
    appendOnly: true,
    orderBy: "created_at.desc",
    ownerField: "submitted_by",
  },
  chw_visits: {
    fields: [
      "patient_id",
      "facility_id",
      "household_id",
      "head_of_household",
      "members_count",
      "location",
      "latitude",
      "longitude",
      "accuracy_meters",
      "distance_km",
      "priority",
      "status",
      "risk_category",
      "screening_notes",
      "dhis2_event_id",
    ],
    allowPatch: true,
    orderBy: "updated_at.desc",
    ownerField: "chw_id",
  },
  imaging_scans: {
    fields: [
      "patient_id",
      "modality",
      "body_part",
      "storage_path",
      "findings",
      "overall_confidence",
      "specialist_review_required",
      "notes",
      "scanned_at",
    ],
    allowPatch: true,
    orderBy: "scanned_at.desc",
    ownerField: "uploaded_by",
    restrictWriteRoles: ["doctor", "lab", "admin"],
  },
  pharmacy_inventory: {
    fields: [
      "facility_id",
      "name",
      "category",
      "dosage",
      "form",
      "pack_size",
      "stock_status",
      "quantity",
      "reorder_threshold",
      "unit_price",
      "currency",
      "prescription_required",
      "usage_instructions",
    ],
    allowPatch: true,
    allowDelete: true,
    orderBy: "updated_at.desc",
    ownerField: "updated_by",
    restrictWriteRoles: ["pharmacist", "government", "admin"],
  },
  medication_batches: {
    fields: [
      "inventory_id",
      "facility_id",
      "batch_number",
      "gtin_barcode",
      "medicine_name",
      "manufacturer",
      "category",
      "dosage_form",
      "stock_units",
      "unit_cost",
      "currency",
      "manufacture_date",
      "expiry_date",
      "storage_condition",
      "chemical_assay_status",
      "burn_rate_per_day",
      "is_redistributed",
      "transfer_manifest_id",
    ],
    allowPatch: true,
    orderBy: "expiry_date.asc",
    restrictWriteRoles: ["pharmacist", "government", "admin"],
  },
  regional_supply_hubs: {
    fields: [
      "name",
      "region",
      "country_code",
      "hub_type",
      "latitude",
      "longitude",
      "overall_health_score",
      "overall_status",
      "average_days_of_stock",
      "facilities_supplied",
      "population_served",
      "lead_time_days",
      "drone_delivery_active",
      "active_dispatches_count",
      "last_delivery_received",
    ],
    allowPatch: true,
    orderBy: "name.asc",
    restrictWriteRoles: ["pharmacist", "government", "admin"],
  },
  hub_medicine_stock: {
    fields: [
      "hub_id",
      "medicine_name",
      "category",
      "stock_units",
      "buffer_threshold_units",
      "days_of_stock_remaining",
      "daily_consumption_units",
      "status",
      "cold_chain_required",
    ],
    allowPatch: true,
    orderBy: "days_of_stock_remaining.asc",
    restrictWriteRoles: ["pharmacist", "government", "admin"],
  },
  seasonal_demand_forecasts: {
    fields: [
      "medicine_name",
      "category",
      "unit",
      "country_code",
      "month_iso",
      "actual_usage",
      "forecast_demand",
      "safety_buffer",
      "upper_band",
      "lower_band",
      "rainfall_mm",
      "disease_index",
      "primary_risk_disease",
    ],
    allowPatch: true,
    orderBy: "month_iso.asc",
    restrictWriteRoles: ["government", "researcher", "admin"],
  },
  lab_specimens: {
    fields: [
      "patient_id",
      "ordered_by",
      "facility_id",
      "test_type",
      "specimen_type",
      "priority",
      "current_stage",
      "tamper_seal_id",
      "current_temperature_c",
      "temp_required_range",
      "cold_chain_compliant",
      "current_custodian_id",
      "current_location",
      "result",
      "flag",
    ],
    allowPatch: true,
    orderBy: "updated_at.desc",
    restrictWriteRoles: ["lab", "doctor", "admin"],
  },
  specimen_custody_logs: {
    fields: [
      "specimen_id",
      "stage",
      "facility_name",
      "temperature_c",
      "temperature_status",
      "tamper_seal_status",
      "notes",
      "signature_hash",
    ],
    appendOnly: true,
    orderBy: "recorded_at.desc",
    ownerField: "custodian_id",
    restrictWriteRoles: ["lab", "doctor", "chw", "admin"],
  },
  epidemic_clusters: {
    fields: [
      "disease",
      "region",
      "country_code",
      "latitude",
      "longitude",
      "case_count",
      "percentage_change",
      "trend",
      "alert_level",
      "signals",
      "confidence",
    ],
    allowPatch: true,
    orderBy: "updated_at.desc",
    restrictWriteRoles: ["government", "researcher", "admin"],
  },
  health_equity_regions: {
    fields: [
      "name",
      "country_code",
      "population",
      "doctor_ratio",
      "facilities_count",
      "facility_density",
      "avg_travel_time_minutes",
      "disease_burden",
      "priority_score",
      "recommended_interventions",
    ],
    allowPatch: true,
    orderBy: "priority_score.desc",
    restrictWriteRoles: ["government", "admin"],
  },
  clinical_exchange_events: {
    fields: [
      "target_role",
      "patient_id",
      "category",
      "title",
      "content",
      "priority",
      "acknowledged_by",
      "acknowledged_at",
    ],
    allowPatch: true,
    orderBy: "created_at.desc",
    ownerField: "sender_id",
  },
  payment_settlements: {
    fields: [
      "settlement_number",
      "beneficiary_id",
      "appointment_id",
      "category",
      "title",
      "amount",
      "currency",
      "fee_breakdown",
      "payment_method",
      "payment_reference",
      "status",
      "transaction_hash",
      "qr_code_token",
      "notes",
    ],
    allowPatch: false,
    orderBy: "created_at.desc",
    ownerField: "payer_id",
  },
};

function sanitizePayload(
  raw: Record<string, unknown>,
  allowedFields: string[]
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const field of allowedFields) {
    if (!Object.prototype.hasOwnProperty.call(raw, field)) continue;
    const val = raw[field];
    if (typeof val === "string") {
      out[field] = val.trim().slice(0, 4000);
    } else if (typeof val === "number") {
      if (Number.isFinite(val)) out[field] = val;
    } else if (typeof val === "boolean" || val === null) {
      out[field] = val;
    } else if (Array.isArray(val)) {
      out[field] = val.slice(0, 100);
    } else if (val && typeof val === "object") {
      out[field] = val;
    }
  }
  return out;
}

export function attachClinicalSupabaseRoutes(router: express.Router): void {
  // --- SUPER ADMIN: LIST & MANAGE ALL PROFILES ---
  router.get(
    "/admin/profiles",
    requireSupabaseAuth,
    requireSupabaseRole("admin"),
    async (req: AuthenticatedSupabaseRequest, res) => {
      const config = getSupabaseConfig()!;
      try {
        const upstream = await supabaseUserRest(
          config,
          `/profiles?select=id,email,full_name,role,country_code,country_name,health_facility,specialty,national_health_id_or_license,email_verified,mfa_enabled,is_active,last_login_at,created_at,updated_at&order=created_at.desc&limit=500`,
          req.supabaseToken!
        );
        const rows = await upstream.json().catch(() => []);
        await writeClinicalAuditLog(req, "admin_profiles_listed", "profiles", null, {
          count: Array.isArray(rows) ? rows.length : 0,
        });
        await writeClinicalAuditLog(req, "workspace_bootstrap_read", "clinical_bundle", null, {
        patientsReturned: patients.length,
        labSpecimensReturned: labSpecimens.length,
        chwVisitsReturned: chwVisits.length,
      });

      return res.json({ ok: upstream.ok, profiles: upstream.ok ? rows : [] });
      } catch {
        return res.status(502).json({ ok: false, error: "Unable to load profiles." });
      }
    }
  );

  router.patch(
    "/admin/profiles/:id/role",
    requireSupabaseAuth,
    requireSupabaseRole("admin"),
    async (req: AuthenticatedSupabaseRequest, res) => {
      const config = getSupabaseConfig()!;
      const targetId = req.params.id;
      if (!isValidUuid(targetId)) {
        return res.status(400).json({ ok: false, error: "Invalid profile ID." });
      }
      const body = req.body && typeof req.body === "object" ? (req.body as Record<string, unknown>) : {};
      const newRole = typeof body.role === "string" ? body.role.trim().toLowerCase() : "";
      const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 400) : "";

      if (!VALID_ROLES.has(newRole as SupabaseUserRole)) {
        return res.status(400).json({ ok: false, error: "Invalid target role." });
      }

      try {
        const rpcRes = await supabaseUserRest(config, `/rpc/admin_set_user_role`, req.supabaseToken!, {
          method: "POST",
          body: JSON.stringify({
            target_user_id: targetId,
            new_role: newRole,
            reason: reason || "Updated by Super Admin",
          }),
        });
        if (!rpcRes.ok) {
          return res.status(400).json({ ok: false, error: "Unable to update user role." });
        }
        await writeClinicalAuditLog(req, "admin_role_updated", "profiles", targetId, {
          newRole,
          reason: reason || "Updated by Super Admin",
        });
        await writeClinicalAuditLog(req, "admin_role_updated", "profiles", targetId, {
          newRole,
          reason: reason || "Updated by Super Admin",
        });
        return res.json({ ok: true });
      } catch {
        return res.status(502).json({ ok: false, error: "Database error updating role." });
      }
    }
  );

  // --- REAL GS1 / BATCH ANTI-COUNTERFEIT VERIFICATION ---
  router.get(
    "/verify-batch/:batchNumber",
    requireSupabaseAuth,
    async (req: AuthenticatedSupabaseRequest, res) => {
      const config = getSupabaseConfig()!;
      const batchNumber = req.params.batchNumber.trim().slice(0, 80);
      if (!batchNumber || !/^[A-Za-z0-9._-]+$/.test(batchNumber)) {
        return res.status(400).json({ ok: false, error: "Invalid batch number format." });
      }
      try {
        const upstream = await supabaseUserRest(
          config,
          `/medication_batches?batch_number=eq.${encodeURIComponent(batchNumber)}&select=*&limit=1`,
          req.supabaseToken!
        );
        const rows = (await upstream.json().catch(() => [])) as unknown[];
        if (!upstream.ok || !Array.isArray(rows) || rows.length === 0) {
          return res.json({ ok: true, found: false, batch: null });
        }
        return res.json({ ok: true, found: true, batch: rows[0] });
      } catch {
        return res.status(502).json({ ok: false, error: "Unable to verify batch number." });
      }
    }
  );

  // --- AUTHENTICATED WORKSPACE BOOTSTRAP (PARALLEL RLS-FILTERED HYDRATION) ---
  router.get(
    "/data/bootstrap",
    requireSupabaseAuth,
    async (req: AuthenticatedSupabaseRequest, res) => {
      const config = getSupabaseConfig()!;
      const token = req.supabaseToken!;
      const role = req.supabaseProfile!.role;

      const safeGet = async (endpoint: string) => {
        try {
          const r = await supabaseUserRest(config, endpoint, token);
          if (!r.ok) return [];
          const data = await r.json().catch(() => []);
          return Array.isArray(data) ? data : [];
        } catch {
          return [];
        }
      };

      const [
        consents,
        providers,
        exchangeEvents,
        epidemicClusters,
        pharmacyInventory,
        facilities,
        patients,
        labSpecimens,
        chwVisits,
        roleRequests,
      ] = await Promise.all([
        safeGet("/consent_records?select=*&order=category.asc"),
        safeGet("/authorized_providers?select=*&order=created_at.desc&limit=100"),
        safeGet("/clinical_exchange_events?select=*&order=created_at.desc&limit=100"),
        safeGet("/epidemic_clusters?select=*&order=updated_at.desc&limit=100"),
        safeGet("/pharmacy_inventory?select=*&order=updated_at.desc&limit=100"),
        safeGet("/facilities?select=*&order=name.asc&limit=100"),
        safeGet("/patients?select=*&order=updated_at.desc&limit=100"),
        safeGet("/lab_specimens?select=*&order=updated_at.desc&limit=100"),
        safeGet("/chw_visits?select=*&order=updated_at.desc&limit=100"),
        role === "admin"
          ? safeGet("/role_assignment_requests?select=*&order=created_at.desc&limit=100")
          : Promise.resolve([]),
      ]);

      await writeClinicalAuditLog(req, "workspace_bootstrap_read", "clinical_bundle", null, {
        patientsReturned: patients.length,
        labSpecimensReturned: labSpecimens.length,
        chwVisitsReturned: chwVisits.length,
      });

      return res.json({
        ok: true,
        profile: req.supabaseProfile,
        data: {
          consents,
          providers,
          exchangeEvents,
          epidemicClusters,
          pharmacyInventory,
          facilities,
          patients,
          labSpecimens,
          chwVisits,
          roleRequests,
        },
      });
    }
  );

  // --- GENERIC ALLOWLISTED CRUD FOR ALL CLINICAL & OPERATIONAL TABLES ---
  router.get(
    "/records/:resource",
    requireSupabaseAuth,
    async (req: AuthenticatedSupabaseRequest, res) => {
      const resource = req.params.resource;
      const cfg = CLINICAL_RESOURCES[resource];
      if (!cfg) {
        return res.status(400).json({ ok: false, error: "Unsupported data resource." });
      }
      if (cfg.restrictReadRoles && !cfg.restrictReadRoles.includes(req.supabaseProfile!.role)) {
        return res.status(403).json({ ok: false, error: "Insufficient role permissions." });
      }

      const limitRaw = Number(req.query.limit);
      const limit = Number.isFinite(limitRaw) ? Math.min(250, Math.max(1, Math.floor(limitRaw))) : 100;
      const order = cfg.orderBy || "created_at.desc";
      const config = getSupabaseConfig()!;

      try {
        const upstream = await supabaseUserRest(
          config,
          `/${encodeURIComponent(resource)}?select=*&order=${encodeURIComponent(order)}&limit=${limit}`,
          req.supabaseToken!
        );
        const rows = await upstream.json().catch(() => []);
        if (!upstream.ok) {
          return res.status(upstream.status).json({ ok: false, error: "Unable to read records." });
        }
        const safeRows = Array.isArray(rows) ? rows : [];
        if (SENSITIVE_CLINICAL_RESOURCES.has(resource)) {
          await writeClinicalAuditLog(req, "clinical_record_read", resource, null, {
            rowCount: safeRows.length,
            limit,
          });
        }
        return res.json({ ok: true, rows: safeRows });
      } catch {
        return res.status(502).json({ ok: false, error: "Database error reading records." });
      }
    }
  );

  router.post(
    "/records/:resource",
    requireSupabaseAuth,
    async (req: AuthenticatedSupabaseRequest, res) => {
      const resource = req.params.resource;
      const cfg = CLINICAL_RESOURCES[resource];
      if (!cfg) {
        return res.status(400).json({ ok: false, error: "Unsupported data resource." });
      }
      if (cfg.restrictWriteRoles && !cfg.restrictWriteRoles.includes(req.supabaseProfile!.role)) {
        return res.status(403).json({ ok: false, error: "Insufficient role permissions." });
      }

      const body = req.body && typeof req.body === "object" ? (req.body as Record<string, unknown>) : {};
      const payload = sanitizePayload(body, cfg.fields);
      if (cfg.ownerField) {
        payload[cfg.ownerField] = req.supabaseUserId;
      }
      if (resource === "clinical_exchange_events") {
        payload.sender_role = req.supabaseProfile!.role;
      }
      if (resource === "patients" && req.supabaseProfile!.role === "patient") {
        payload.user_id = req.supabaseUserId;
      }
      if (resource === "payment_settlements") {
        // Real payment verification requires a server-side provider webhook.
        payload.status = "pending";
      }
      if (Object.keys(payload).length === 0) {
        return res.status(400).json({ ok: false, error: "No valid fields supplied." });
      }

      const config = getSupabaseConfig()!;
      try {
        const upstream = await supabaseUserRest(
          config,
          `/${encodeURIComponent(resource)}`,
          req.supabaseToken!,
          {
            method: "POST",
            headers: { Prefer: "return=representation" },
            body: JSON.stringify(payload),
          }
        );
        const data = await upstream.json().catch(() => null);
        if (!upstream.ok) {
          return res.status(400).json({ ok: false, error: "Unable to create record." });
        }
        const created = Array.isArray(data) ? data[0] : data;
        if (SENSITIVE_CLINICAL_RESOURCES.has(resource)) {
          await writeClinicalAuditLog(
            req,
            "clinical_record_created",
            resource,
            created && typeof created === "object" && "id" in created ? String((created as { id?: unknown }).id) : null
          );
        }
        return res.status(201).json({ ok: true, row: created });
      } catch {
        return res.status(502).json({ ok: false, error: "Database error creating record." });
      }
    }
  );

  router.patch(
    "/records/:resource/:id",
    requireSupabaseAuth,
    async (req: AuthenticatedSupabaseRequest, res) => {
      const resource = req.params.resource;
      const cfg = CLINICAL_RESOURCES[resource];
      if (!cfg || cfg.appendOnly || !cfg.allowPatch) {
        return res.status(400).json({ ok: false, error: "Resource does not permit updates." });
      }
      if (!isValidUuid(req.params.id)) {
        return res.status(400).json({ ok: false, error: "Invalid record ID." });
      }
      if (
        cfg.restrictWriteRoles &&
        resource !== "clinical_exchange_events" &&
        !cfg.restrictWriteRoles.includes(req.supabaseProfile!.role)
      ) {
        return res.status(403).json({ ok: false, error: "Insufficient role permissions." });
      }

      const body = req.body && typeof req.body === "object" ? (req.body as Record<string, unknown>) : {};
      const payload = sanitizePayload(body, cfg.fields);
      if (resource === "clinical_exchange_events") {
        // Non-senders can only acknowledge events
        const ackPayload: Record<string, unknown> = {
          acknowledged_by: req.supabaseUserId,
          acknowledged_at: new Date().toISOString(),
        };
        const config = getSupabaseConfig()!;
        try {
          const upstream = await supabaseUserRest(
            config,
            `/${encodeURIComponent(resource)}?id=eq.${encodeURIComponent(req.params.id)}`,
            req.supabaseToken!,
            {
              method: "PATCH",
              headers: { Prefer: "return=representation" },
              body: JSON.stringify(ackPayload),
            }
          );
          const data = await upstream.json().catch(() => null);
          return res.json({ ok: upstream.ok, row: Array.isArray(data) ? data[0] : data });
        } catch {
          return res.status(502).json({ ok: false, error: "Database error updating event." });
        }
      }

      if (Object.keys(payload).length === 0) {
        return res.status(400).json({ ok: false, error: "No valid fields supplied." });
      }

      const config = getSupabaseConfig()!;
      try {
        const upstream = await supabaseUserRest(
          config,
          `/${encodeURIComponent(resource)}?id=eq.${encodeURIComponent(req.params.id)}`,
          req.supabaseToken!,
          {
            method: "PATCH",
            headers: { Prefer: "return=representation" },
            body: JSON.stringify(payload),
          }
        );
        const data = await upstream.json().catch(() => null);
        if (!upstream.ok) {
          return res.status(400).json({ ok: false, error: "Unable to update record." });
        }
        if (SENSITIVE_CLINICAL_RESOURCES.has(resource)) {
          await writeClinicalAuditLog(req, "clinical_record_updated", resource, req.params.id, {
            fieldsUpdated: Object.keys(payload),
          });
        }
        return res.json({ ok: true, row: Array.isArray(data) ? data[0] : data });
      } catch {
        return res.status(502).json({ ok: false, error: "Database error updating record." });
      }
    }
  );

  router.delete(
    "/records/:resource/:id",
    requireSupabaseAuth,
    async (req: AuthenticatedSupabaseRequest, res) => {
      const resource = req.params.resource;
      const cfg = CLINICAL_RESOURCES[resource];
      if (!cfg || cfg.appendOnly || !cfg.allowDelete) {
        return res.status(400).json({ ok: false, error: "Resource does not permit deletion." });
      }
      if (!isValidUuid(req.params.id)) {
        return res.status(400).json({ ok: false, error: "Invalid record ID." });
      }
      if (cfg.restrictWriteRoles && !cfg.restrictWriteRoles.includes(req.supabaseProfile!.role)) {
        return res.status(403).json({ ok: false, error: "Insufficient role permissions." });
      }

      const config = getSupabaseConfig()!;
      try {
        const upstream = await supabaseUserRest(
          config,
          `/${encodeURIComponent(resource)}?id=eq.${encodeURIComponent(req.params.id)}`,
          req.supabaseToken!,
          { method: "DELETE" }
        );
        if (upstream.ok && SENSITIVE_CLINICAL_RESOURCES.has(resource)) {
          await writeClinicalAuditLog(req, "clinical_record_deleted", resource, req.params.id);
        }
        if (upstream.ok && SENSITIVE_CLINICAL_RESOURCES.has(resource)) {
          await writeClinicalAuditLog(req, "clinical_record_deleted", resource, req.params.id);
        }
        return res.json({ ok: upstream.ok });
      } catch {
        return res.status(502).json({ ok: false, error: "Database error deleting record." });
      }
    }
  );
}
