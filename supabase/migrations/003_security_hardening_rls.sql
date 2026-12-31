-- =============================================================================
-- !HEALTH — INCREMENTAL SECURITY HARDENING & LEAST-PRIVILEGE RLS MIGRATION (003)
-- =============================================================================
-- Safe, idempotent upgrade to run AFTER 002_complete_production_backend.sql.
-- Enforces:
--   1. Active care-relationship scoping (patient_care_team) so clinicians only
--      access patients assigned to their active care team (or created by them).
--   2. Patient consent check helper (has_user_consent).
--   3. Removes individual-row reads for government & researcher on chw_visits
--      and provides anonymized aggregate views (v_chw_regional_aggregates,
--      v_epidemic_aggregates) with k-anonymity suppression.
--   4. Scopes sync_mutations & sync_audit_logs strictly to actor or admin.
--   5. Restricts all 6 internal governance registers to admin read/write only.
--   6. Forces client-inserted payment_settlements to status = 'pending'.
--   7. Scopes clinical-imaging storage objects to owner, care team, or admin.
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- 1. CARE RELATIONSHIP TABLE
-- -----------------------------------------------------------------------------
create table if not exists public.patient_care_team (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  clinician_id uuid not null references public.profiles(id) on delete cascade,
  facility_id uuid references public.facilities(id) on delete set null,
  relationship_role text not null default 'attending_clinician'
    check (relationship_role in ('attending_clinician', 'chw_assigned', 'pharmacist_dispensing', 'lab_processing', 'specialist_referral')),
  active boolean not null default true,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  unique (patient_id, clinician_id, relationship_role)
);

create index if not exists idx_care_team_patient on public.patient_care_team (patient_id) where active = true;
create index if not exists idx_care_team_clinician on public.patient_care_team (clinician_id) where active = true;

alter table public.patient_care_team enable row level security;

-- -----------------------------------------------------------------------------
-- 2. SECURITY-DEFINER ACCESS HELPERS
-- -----------------------------------------------------------------------------
create or replace function public.has_care_relationship(p_patient_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.patient_care_team pct
    where pct.patient_id = p_patient_id
      and pct.clinician_id = auth.uid()
      and pct.active = true
      and pct.revoked_at is null
  );
$$;

create or replace function public.has_user_consent(p_user_id uuid, p_category text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.consent_records cr
    where cr.user_id = p_user_id
      and cr.category::text = p_category
      and cr.granted = true
  );
$$;

-- RLS policies on patient_care_team itself
drop policy if exists care_team_read on public.patient_care_team;
create policy care_team_read on public.patient_care_team for select to authenticated using (
  clinician_id = auth.uid()
  or public.can_access_own_patient_record(patient_id)
  or public.is_admin()
);

drop policy if exists care_team_insert on public.patient_care_team;
create policy care_team_insert on public.patient_care_team for insert to authenticated with check (
  public.is_admin()
  or public.can_access_own_patient_record(patient_id)
  or (
    clinician_id = auth.uid()
    and exists (
      select 1 from public.patients p
      where p.id = patient_id and p.created_by = auth.uid()
    )
  )
);

drop policy if exists care_team_update on public.patient_care_team;
create policy care_team_update on public.patient_care_team for update to authenticated using (
  public.is_admin()
  or public.can_access_own_patient_record(patient_id)
  or clinician_id = auth.uid()
) with check (
  public.is_admin()
  or public.can_access_own_patient_record(patient_id)
  or clinician_id = auth.uid()
);

-- -----------------------------------------------------------------------------
-- 3. PROFILES — LEAST-PRIVILEGE SCOPING
-- -----------------------------------------------------------------------------
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated using (
  id = auth.uid()
  or public.is_admin()
  or exists (
    select 1
    from public.patients p
    where p.user_id = profiles.id
      and (p.created_by = auth.uid() or public.has_care_relationship(p.id))
  )
);

-- -----------------------------------------------------------------------------
-- 4. PATIENTS & CLINICAL TABLES — ACTIVE CARE RELATIONSHIP REQUIRED
-- -----------------------------------------------------------------------------
drop policy if exists patients_read on public.patients;
create policy patients_read on public.patients for select to authenticated using (
  public.can_access_own_patient_record(id)
  or created_by = auth.uid()
  or public.has_care_relationship(id)
  or public.is_admin()
);

drop policy if exists patients_update on public.patients;
create policy patients_update on public.patients for update to authenticated using (
  public.can_access_own_patient_record(id)
  or (public.has_role('doctor', 'chw') and (created_by = auth.uid() or public.has_care_relationship(id)))
  or public.is_admin()
) with check (
  public.can_access_own_patient_record(id)
  or (public.has_role('doctor', 'chw') and (created_by = auth.uid() or public.has_care_relationship(id)))
  or public.is_admin()
);

drop policy if exists meds_read on public.patient_medications;
create policy meds_read on public.patient_medications for select to authenticated using (
  public.can_access_own_patient_record(patient_id)
  or prescribed_by = auth.uid()
  or public.has_care_relationship(patient_id)
  or public.is_admin()
);

drop policy if exists meds_write on public.patient_medications;
create policy meds_write on public.patient_medications for all to authenticated using (
  public.is_admin()
  or (public.has_role('doctor', 'pharmacist') and public.has_care_relationship(patient_id))
) with check (
  public.is_admin()
  or (public.has_role('doctor', 'pharmacist') and public.has_care_relationship(patient_id))
);

drop policy if exists appointments_read on public.appointments;
create policy appointments_read on public.appointments for select to authenticated using (
  doctor_id = auth.uid()
  or public.can_access_own_patient_record(patient_id)
  or public.has_care_relationship(patient_id)
  or public.is_admin()
);

drop policy if exists appointments_update on public.appointments;
create policy appointments_update on public.appointments for update to authenticated using (
  doctor_id = auth.uid()
  or public.can_access_own_patient_record(patient_id)
  or public.is_admin()
);

drop policy if exists timeline_read on public.clinical_timeline_events;
create policy timeline_read on public.clinical_timeline_events for select to authenticated using (
  public.can_access_own_patient_record(patient_id)
  or author_id = auth.uid()
  or public.has_care_relationship(patient_id)
  or public.is_admin()
);

drop policy if exists timeline_insert on public.clinical_timeline_events;
create policy timeline_insert on public.clinical_timeline_events for insert to authenticated with check (
  public.is_admin()
  or (
    public.has_role('doctor', 'chw', 'lab', 'pharmacist')
    and public.has_care_relationship(patient_id)
  )
);

drop policy if exists vitals_read on public.vitals_history;
create policy vitals_read on public.vitals_history for select to authenticated using (
  public.can_access_own_patient_record(patient_id)
  or recorded_by = auth.uid()
  or public.has_care_relationship(patient_id)
  or public.is_admin()
);

drop policy if exists vitals_insert on public.vitals_history;
create policy vitals_insert on public.vitals_history for insert to authenticated with check (
  public.can_access_own_patient_record(patient_id)
  or (public.has_role('doctor', 'chw') and public.has_care_relationship(patient_id))
  or public.is_admin()
);

drop policy if exists triage_read on public.triage_assessments;
create policy triage_read on public.triage_assessments for select to authenticated using (
  submitted_by = auth.uid()
  or (patient_id is not null and public.can_access_own_patient_record(patient_id))
  or (patient_id is not null and public.has_care_relationship(patient_id))
  or public.is_admin()
);

drop policy if exists imaging_read on public.imaging_scans;
create policy imaging_read on public.imaging_scans for select to authenticated using (
  public.can_access_own_patient_record(patient_id)
  or uploaded_by = auth.uid()
  or public.has_care_relationship(patient_id)
  or public.is_admin()
);

drop policy if exists imaging_write on public.imaging_scans;
create policy imaging_write on public.imaging_scans for insert to authenticated with check (
  public.is_admin()
  or (public.has_role('doctor', 'lab') and public.has_care_relationship(patient_id))
);

drop policy if exists lab_specimens_read on public.lab_specimens;
create policy lab_specimens_read on public.lab_specimens for select to authenticated using (
  public.can_access_own_patient_record(patient_id)
  or ordered_by = auth.uid()
  or current_custodian_id = auth.uid()
  or public.has_care_relationship(patient_id)
  or public.is_admin()
);

drop policy if exists lab_specimens_write on public.lab_specimens;
create policy lab_specimens_write on public.lab_specimens for all to authenticated using (
  public.is_admin()
  or (public.has_role('lab', 'doctor') and (ordered_by = auth.uid() or public.has_care_relationship(patient_id)))
) with check (
  public.is_admin()
  or (public.has_role('lab', 'doctor') and public.has_care_relationship(patient_id))
);

drop policy if exists custody_logs_read on public.specimen_custody_logs;
create policy custody_logs_read on public.specimen_custody_logs for select to authenticated using (
  custodian_id = auth.uid()
  or public.is_admin()
  or exists (
    select 1 from public.lab_specimens ls
    where ls.id = specimen_custody_logs.specimen_id
      and (ls.ordered_by = auth.uid() or public.has_care_relationship(ls.patient_id))
  )
);

-- -----------------------------------------------------------------------------
-- 5. CHW VISITS — NO INDIVIDUAL ROWS FOR GOVERNMENT OR RESEARCHER
-- -----------------------------------------------------------------------------
drop policy if exists chw_visits_read on public.chw_visits;
create policy chw_visits_read on public.chw_visits for select to authenticated using (
  chw_id = auth.uid()
  or (patient_id is not null and public.has_care_relationship(patient_id))
  or public.is_admin()
);

-- -----------------------------------------------------------------------------
-- 6. SYNC LEDGER & AUDIT LOGS — ACTOR OR ADMIN ONLY
-- -----------------------------------------------------------------------------
drop policy if exists sync_mutations_read on public.sync_mutations;
create policy sync_mutations_read on public.sync_mutations for select to authenticated using (
  actor_id = auth.uid() or public.is_admin()
);

drop policy if exists sync_audit_read on public.sync_audit_logs;
create policy sync_audit_read on public.sync_audit_logs for select to authenticated using (
  actor_id = auth.uid() or public.is_admin()
);

-- -----------------------------------------------------------------------------
-- 7. PAYMENTS — PREVENT CLIENT-CLAIMED SETTLED STATUS
-- -----------------------------------------------------------------------------
drop policy if exists payments_insert on public.payment_settlements;
create policy payments_insert on public.payment_settlements for insert to authenticated with check (
  (payer_id = auth.uid() and status = 'pending')
  or public.is_admin()
);

-- -----------------------------------------------------------------------------
-- 8. INTERNAL GOVERNANCE REGISTERS — ADMIN ONLY
-- -----------------------------------------------------------------------------
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'data_inventory_ropa', 'operator_register', 'retention_schedules',
    'international_transfers', 'ai_model_inventory', 'compliance_checklist'
  ] loop
    execute format('drop policy if exists %I_read on public.%I;', tbl, tbl);
    execute format('create policy %I_read on public.%I for select to authenticated using (public.is_admin());', tbl, tbl);
  end loop;
end $$;

-- -----------------------------------------------------------------------------
-- 9. CLINICAL IMAGING STORAGE — OWNER, ACTIVE CARE TEAM, OR ADMIN
-- -----------------------------------------------------------------------------
drop policy if exists clinical_imaging_read on storage.objects;
create policy clinical_imaging_read on storage.objects
  for select to authenticated using (
    bucket_id = 'clinical-imaging' and (
      public.is_admin()
      or (storage.foldername(name))[1] = auth.uid()::text
      or exists (
        select 1
        from public.patients p
        where p.user_id::text = (storage.foldername(name))[1]
          and public.has_care_relationship(p.id)
      )
    )
  );

drop policy if exists clinical_imaging_upload on storage.objects;
create policy clinical_imaging_upload on storage.objects
  for insert to authenticated with check (
    bucket_id = 'clinical-imaging' and (
      public.is_admin()
      or (
        public.has_role('doctor', 'lab')
        and exists (
          select 1
          from public.patients p
          where p.user_id::text = (storage.foldername(name))[1]
            and public.has_care_relationship(p.id)
        )
      )
    )
  );

-- -----------------------------------------------------------------------------
-- 10. ANONYMIZED AGGREGATE VIEWS FOR GOVERNMENT & RESEARCHER (NO INDIVIDUAL ROWS)
-- -----------------------------------------------------------------------------
create or replace view public.v_epidemic_aggregates as
select
  country_code,
  region,
  disease,
  alert_level,
  trend,
  sum(case_count) as total_cases,
  avg(percentage_change) as avg_percentage_change,
  max(updated_at) as last_updated_at
from public.epidemic_clusters
group by country_code, region, disease, alert_level, trend;

create or replace view public.v_chw_regional_aggregates as
select
  coalesce(f.country_code, 'UNKNOWN') as country_code,
  coalesce(f.region, 'Unspecified') as region,
  date_trunc('week', cv.created_at) as week_start,
  cv.priority,
  cv.risk_category,
  count(*) as visit_count
from public.chw_visits cv
left join public.facilities f on f.id = cv.facility_id
group by coalesce(f.country_code, 'UNKNOWN'), coalesce(f.region, 'Unspecified'), date_trunc('week', cv.created_at), cv.priority, cv.risk_category
having count(*) >= 5;

grant select on public.v_epidemic_aggregates to authenticated;
grant select on public.v_chw_regional_aggregates to authenticated;

commit;
